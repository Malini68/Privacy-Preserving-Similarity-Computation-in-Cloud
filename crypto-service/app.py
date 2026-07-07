"""
Flask microservice: Paillier encryption, homomorphic ops, SSED, split-key partial decrypt.
"""

import os
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS

from paillier_crypto import (
    SplitKeyMaterial,
    _deserialize_encrypted,
    _serialize_encrypted,
    compute_ssed_ciphertexts,
    get_or_create_keys,
    serialize_public_key,
)

app = Flask(__name__)
CORS(app)

KEYS_PATH = os.environ.get("PAILLIER_KEYS_PATH", str(Path(__file__).resolve().parent / "keys.json"))
km: SplitKeyMaterial | None = None


def get_km() -> SplitKeyMaterial:
    global km
    if km is None:
        km = get_or_create_keys(KEYS_PATH)
    return km


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "crypto-service"})


@app.route("/public-key", methods=["GET"])
def public_key():
    k = get_km()
    return jsonify(serialize_public_key(k.public_key))


@app.route("/encrypt", methods=["POST"])
def encrypt():
    data = request.get_json(force=True)
    plaintext = int(data["plaintext"])
    k = get_km()
    enc = k.encrypt_int(plaintext)
    return jsonify({"encrypted": _serialize_encrypted(enc)})


@app.route("/decrypt", methods=["POST"])
def decrypt():
    data = request.get_json(force=True)
    k = get_km()
    enc = _deserialize_encrypted(data["encrypted"], k.public_key)
    value = k.decrypt_int(enc)
    return jsonify({"plaintext": value})


@app.route("/homomorphic-add", methods=["POST"])
def homomorphic_add():
    data = request.get_json(force=True)
    k = get_km()
    e1 = _deserialize_encrypted(data["a"], k.public_key)
    e2 = _deserialize_encrypted(data["b"], k.public_key)
    out = k.homomorphic_add(e1, e2)
    return jsonify({"result": _serialize_encrypted(out)})


@app.route("/scalar-multiply", methods=["POST"])
def scalar_multiply():
    data = request.get_json(force=True)
    k = get_km()
    enc = _deserialize_encrypted(data["encrypted"], k.public_key)
    scalar = int(data["scalar"])
    out = k.scalar_multiply(enc, scalar)
    return jsonify({"result": _serialize_encrypted(out)})


@app.route("/encrypt-vector", methods=["POST"])
def encrypt_vector():
    """Encrypt each dimension and each squared value (for SSED)."""
    data = request.get_json(force=True)
    values = [int(x) for x in data["values"]]
    k = get_km()
    enc_vals = []
    enc_sq = []
    for v in values:
        enc_vals.append(_serialize_encrypted(k.encrypt_int(v)))
        enc_sq.append(_serialize_encrypted(k.encrypt_int(v * v)))
    return jsonify({"encrypted": enc_vals, "encryptedSquares": enc_sq})


@app.route("/compute-ssed", methods=["POST"])
def compute_ssed():
    """
    Homomorphically compute E(sum_i (a_i - b_i)^2) from four ciphertext vectors.
    """
    data = request.get_json(force=True)
    k = get_km()
    total = compute_ssed_ciphertexts(
        k,
        data["enc_a"],
        data["enc_b"],
        data["enc_a_sq"],
        data["enc_b_sq"],
    )
    return jsonify({"encryptedSSED": _serialize_encrypted(total)})


@app.route("/partial-decrypt/s1", methods=["POST"])
def partial_s1():
    data = request.get_json(force=True)
    k = get_km()
    enc = _deserialize_encrypted(data["encrypted"], k.public_key)
    partial1 = k.partial_decrypt_server1(enc)
    return jsonify({"partial1": partial1, "n_sq": k.n_sq})


@app.route("/partial-decrypt/s2", methods=["POST"])
def partial_s2():
    """Combine S1 partial with S2 share and return plaintext via textbook decrypt."""
    data = request.get_json(force=True)
    k = get_km()
    enc = _deserialize_encrypted(data["encrypted"], k.public_key)
    partial1 = int(data["partial1"])
    u = k.partial_decrypt_server2(partial1, enc)
    plaintext = k.decrypt_from_partial_product(u)
    return jsonify({"c_lambda_mod_nsq": u, "plaintext": plaintext})


@app.route("/decrypt-result", methods=["POST"])
def decrypt_result():
    """Full decrypt (single trusted crypto module) — for comparison with two-step flow."""
    data = request.get_json(force=True)
    k = get_km()
    enc = _deserialize_encrypted(data["encrypted"], k.public_key)
    plaintext = k.decrypt_int(enc)
    return jsonify({"plaintext": plaintext})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_DEBUG") == "1")
