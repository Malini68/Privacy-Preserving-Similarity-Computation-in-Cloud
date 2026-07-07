import axios from "axios";

/**
 * HTTP client for the Python Paillier crypto microservice.
 */
export function createCryptoClient(baseUrl) {
  const http = axios.create({
    baseURL: baseUrl.replace(/\/$/, ""),
    timeout: 120000,
    headers: { "Content-Type": "application/json" },
  });

  return {
    async encryptVector(values) {
      const { data } = await http.post("/encrypt-vector", { values });
      return {
        encrypted: data.encrypted,
        encryptedSquares: data.encryptedSquares,
      };
    },

    async computeSSED(enc_a, enc_b, enc_a_sq, enc_b_sq) {
      const { data } = await http.post("/compute-ssed", {
        enc_a,
        enc_b,
        enc_a_sq,
        enc_b_sq,
      });
      return data.encryptedSSED;
    },

    async decryptResult(encrypted) {
      const { data } = await http.post("/decrypt-result", { encrypted });
      return data.plaintext;
    },

    async decryptTwoStep(encrypted) {
      const s1 = await http.post("/partial-decrypt/s1", { encrypted });
      const s2 = await http.post("/partial-decrypt/s2", {
        encrypted,
        partial1: s1.data.partial1,
      });
      return {
        plaintext: s2.data.plaintext,
        cLambdaModNsq: s2.data.c_lambda_mod_nsq,
      };
    },

    async health() {
      const { data } = await http.get("/health");
      return data;
    },
  };
}
