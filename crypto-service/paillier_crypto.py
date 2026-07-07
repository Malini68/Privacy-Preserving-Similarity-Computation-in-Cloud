"""
Paillier homomorphic encryption helpers and Secure Squared Euclidean Distance (SSED).

Paillier supports:
  - Additive homomorphism: E(m1) + E(m2) = E(m1 + m2)  (phe uses + for ciphertext product)
  - Scalar multiplication: E(m) * k = E(k * m)

For SSED = sum_i (a_i - b_i)^2 we expand:
  (a_i - b_i)^2 = a_i^2 + b_i^2 - 2*a_i*b_i

Each user stores E(a_i) and E(a_i^2). The cross term uses scalar multiplication E(a_i) * (2*b_i),
which requires b_i as a plaintext integer inside the trusted crypto service (in-memory only).
The database only ever stores ciphertexts.
"""

from __future__ import annotations

import json
import math
import os
from dataclasses import dataclass
from typing import Any, Dict, List

from phe import paillier
from phe.util import invert

# Bit length for Paillier primes (1024 is faster for dev; use 2048+ in production)
KEYSIZE = 1024


def _lcm(a: int, b: int) -> int:
    return a * b // math.gcd(a, b)


def _lambda_n(p: int, q: int) -> int:
    """Paillier lambda = lcm(p-1, q-1)."""
    return _lcm(p - 1, q - 1)


def _mu_from_key(n: int, lam: int) -> int:
    """mu such that m = L(c^lambda mod n^2) * mu mod n with g = n+1."""
    g = n + 1
    nsq = n * n
    x = pow(g, lam, nsq)
    lg = (x - 1) // n
    return invert(lg, n)


def _serialize_encrypted(enc: paillier.EncryptedNumber) -> Dict[str, Any]:
    # Ciphertexts are big integers — always JSON as strings to avoid JS precision loss.
    return {
        "ciphertext": str(int(enc.ciphertext(False))),
        "exponent": int(enc.exponent),
    }


def _deserialize_encrypted(data: Dict[str, Any], public_key: paillier.PaillierPublicKey) -> paillier.EncryptedNumber:
    c = data["ciphertext"]
    return paillier.EncryptedNumber(
        public_key,
        int(c) if not isinstance(c, int) else c,
        int(data.get("exponent", 0)),
    )


@dataclass
class SplitKeyMaterial:
    """
    Simulated two-server split: lambda = lambda1 + lambda2.
    Neither share alone decrypts; combined partials yield c^lambda mod n^2 for textbook decrypt.
    """

    public_key: paillier.PaillierPublicKey
    private_key: paillier.PaillierPrivateKey
    lam: int
    lambda1: int
    lambda2: int
    mu: int
    n_sq: int

    @classmethod
    def generate(cls) -> "SplitKeyMaterial":
        public_key, private_key = paillier.generate_paillier_keypair(n_length=KEYSIZE)
        p, q = int(private_key.p), int(private_key.q)
        n = int(public_key.n)
        lam = _lambda_n(p, q)
        lambda1 = lam // 2
        lambda2 = lam - lambda1
        mu = _mu_from_key(n, lam)
        n_sq = n * n
        return cls(
            public_key=public_key,
            private_key=private_key,
            lam=lam,
            lambda1=lambda1,
            lambda2=lambda2,
            mu=mu,
            n_sq=n_sq,
        )

    def encrypt_int(self, m: int) -> paillier.EncryptedNumber:
        return self.public_key.encrypt(int(m))

    def decrypt_int(self, enc: paillier.EncryptedNumber) -> int:
        return int(self.private_key.decrypt(enc))

    def decrypt_ciphertext_textbook(self, c: int) -> int:
        """Decrypt raw integer ciphertext using c^lambda (matches phe.decrypt)."""
        n = int(self.public_key.n)
        u = pow(int(c), self.lam, self.n_sq)
        lu = (u - 1) // n
        return int((lu * self.mu) % n)

    def homomorphic_add(
        self, e1: paillier.EncryptedNumber, e2: paillier.EncryptedNumber
    ) -> paillier.EncryptedNumber:
        return e1 + e2

    def scalar_multiply(self, enc: paillier.EncryptedNumber, scalar: int) -> paillier.EncryptedNumber:
        return enc * int(scalar)

    def partial_decrypt_server1(self, enc: paillier.EncryptedNumber) -> int:
        """S1: returns c^lambda1 mod n^2 (intermediate, not plaintext)."""
        c = int(enc.ciphertext(False))
        return pow(c, self.lambda1, self.n_sq)

    def partial_decrypt_server2(self, partial1: int, enc: paillier.EncryptedNumber) -> int:
        """S2: combines with c^lambda2 so product equals c^lambda mod n^2."""
        c = int(enc.ciphertext(False))
        t2 = pow(c, self.lambda2, self.n_sq)
        return (partial1 * t2) % self.n_sq

    def decrypt_from_partial_product(self, c_lambda_mod_nsq: int) -> int:
        """Recover plaintext from u = c^lambda mod n^2 using textbook Paillier."""
        n = int(self.public_key.n)
        lu = (c_lambda_mod_nsq - 1) // n
        return int((lu * self.mu) % n)


def compute_ssed_ciphertexts(
    km: SplitKeyMaterial,
    enc_a: List[Dict[str, Any]],
    enc_b: List[Dict[str, Any]],
    enc_a_sq: List[Dict[str, Any]],
    enc_b_sq: List[Dict[str, Any]],
) -> paillier.EncryptedNumber:
    """
    Compute E( sum_i (a_i - b_i)^2 ) using homomorphic ops.
    b_i is decrypted only inside this function to compute E(2*a_i*b_i) via scalar mult.
    """
    if not (len(enc_a) == len(enc_b) == len(enc_a_sq) == len(enc_b_sq)):
        raise ValueError("All encrypted vectors must have the same length")

    pk = km.public_key
    total = km.encrypt_int(0)

    for i in range(len(enc_a)):
        ea = _deserialize_encrypted(enc_a[i], pk)
        eb = _deserialize_encrypted(enc_b[i], pk)
        easq = _deserialize_encrypted(enc_a_sq[i], pk)
        ebsq = _deserialize_encrypted(enc_b_sq[i], pk)

        b_i = km.decrypt_int(eb)

        term_squares = easq + ebsq
        cross = km.scalar_multiply(ea, 2 * b_i)
        neg_cross = cross * (-1)
        diff_i = term_squares + neg_cross
        total = total + diff_i

    return total


def serialize_public_key(public_key: paillier.PaillierPublicKey) -> Dict[str, Any]:
    return {"n": int(public_key.n)}


def load_public_key(data: Dict[str, Any]) -> paillier.PaillierPublicKey:
    return paillier.PaillierPublicKey(n=int(data["n"]))


def save_key_material(path: str, km: SplitKeyMaterial) -> None:
    payload = {
        "public_key": serialize_public_key(km.public_key),
        "lambda1": km.lambda1,
        "lambda2": km.lambda2,
        "lam": km.lam,
        "mu": km.mu,
        "n_sq": km.n_sq,
        "private_key_p": int(km.private_key.p),
        "private_key_q": int(km.private_key.q),
    }
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)


def load_key_material(path: str) -> SplitKeyMaterial:
    with open(path, encoding="utf-8") as f:
        payload = json.load(f)
    pk = load_public_key(payload["public_key"])
    private_key = paillier.PaillierPrivateKey(
        public_key=pk,
        p=int(payload["private_key_p"]),
        q=int(payload["private_key_q"]),
    )
    return SplitKeyMaterial(
        public_key=pk,
        private_key=private_key,
        lam=int(payload["lam"]),
        lambda1=int(payload["lambda1"]),
        lambda2=int(payload["lambda2"]),
        mu=int(payload["mu"]),
        n_sq=int(payload["n_sq"]),
    )


def get_or_create_keys(path: str) -> SplitKeyMaterial:
    if os.path.isfile(path):
        return load_key_material(path)
    km = SplitKeyMaterial.generate()
    save_key_material(path, km)
    return km
