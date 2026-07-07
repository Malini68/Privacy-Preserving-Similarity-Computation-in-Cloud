import { Router } from "express";
import { User } from "../models/User.js";
import {
  INTEREST_ORDER,
  INTEREST_LABELS,
  validateInterestKeys,
  interestsToVector,
  keysToLabelString,
} from "../constants/interests.js";
import {
  ssedToSimilarityPercent,
  similarityTier,
  tierLabel,
} from "../utils/similarityMetrics.js";
import {
  getCachedPair,
  setCachedPair,
  invalidateUser,
} from "../services/similarityCache.js";

/**
 * Serialize ciphertext objects for the crypto service (big integers as strings in JSON).
 */
function toCryptoPayload(stored) {
  return stored.map((x) => ({
    ciphertext: x.ciphertext,
    exponent: x.exponent,
  }));
}

async function saveEncryptedProfile(userId, values, interestKeys, crypto) {
  const { encrypted, encryptedSquares } = await crypto.encryptVector(values);
  const mapEnc = (arr) =>
    arr.map((e) => ({
      ciphertext: String(e.ciphertext),
      exponent: String(e.exponent),
    }));
  await User.findByIdAndUpdate(userId, {
    encryptedVector: mapEnc(encrypted),
    encryptedSquares: mapEnc(encryptedSquares),
    interestKeys: interestKeys || [],
  });
}

/** Homomorphic product only */
async function computeEncryptedSSEDOnly(me, other, crypto) {
  return crypto.computeSSED(
    toCryptoPayload(me.encryptedVector),
    toCryptoPayload(other.encryptedVector),
    toCryptoPayload(me.encryptedSquares),
    toCryptoPayload(other.encryptedSquares)
  );
}

/** Full pipeline: homomorphic SSED + decrypt (trusted crypto) */
async function computeDecryptedSSED(me, other, crypto) {
  const encryptedSSED = await computeEncryptedSSEDOnly(me, other, crypto);
  const raw = await crypto.decryptResult(encryptedSSED);
  const ssed = Number(raw);
  return { encryptedSSED, ssed };
}

export function apiRoutes({ crypto, authMiddleware }) {
  const r = Router();

  const handleProfileSave = async (req, res) => {
    try {
      let values;
      let interestKeys = [];

      if (Array.isArray(req.body.interests) && req.body.interests.length > 0) {
        const v = validateInterestKeys(req.body.interests);
        if (!v.valid) {
          return res.status(400).json({ error: v.error });
        }
        values = v.vector;
        interestKeys = [...new Set(req.body.interests.map((k) => String(k).toLowerCase().trim()))];
      } else {
        const raw = req.body.vector ?? req.body.values;
        if (!Array.isArray(raw) || raw.length === 0) {
          return res
            .status(400)
            .json({ error: "Provide interests[] or a non-empty vector[] of integers" });
        }
        values = raw.map((x) => Number(x));
        if (values.some((n) => !Number.isFinite(n) || !Number.isInteger(n))) {
          return res.status(400).json({ error: "vector must contain integers only" });
        }
        if (values.length !== INTEREST_ORDER.length) {
          return res.status(400).json({
            error: `vector must have exactly ${INTEREST_ORDER.length} dimensions (or use interests[])`,
          });
        }
        for (let i = 0; i < values.length; i++) {
          if (values[i] !== 0 && values[i] !== 1) {
            return res.status(400).json({ error: "legacy vector must be binary (0 or 1)" });
          }
        }
        interestKeys = [];
        for (let i = 0; i < values.length; i++) {
          if (values[i] === 1) interestKeys.push(INTEREST_ORDER[i]);
        }
      }

      await saveEncryptedProfile(req.userId, values, interestKeys, crypto);
      invalidateUser(req.userId);

      return res.json({
        message: "Profile stored (encrypted)",
        dimensions: values.length,
        interestKeys,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to save profile — is crypto-service running?" });
    }
  };

  r.post("/create-profile", authMiddleware, handleProfileSave);
  r.put("/profile", authMiddleware, handleProfileSave);

  r.get("/profile", authMiddleware, async (req, res) => {
    const user = await User.findById(req.userId).select("-passwordHash").lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    const hasProfile = user.encryptedVector?.length > 0;
    let vectorPreview = "";
    if (hasProfile && user.interestKeys?.length) {
      vectorPreview = interestsToVector(user.interestKeys).join(",");
    }
    const ev = user.encryptedVector?.[0];
    return res.json({
      id: user._id.toString(),
      email: user.email,
      displayName: user.displayName,
      hasProfile,
      interestKeys: user.interestKeys || [],
      interestLabels: keysToLabelString(user.interestKeys || []),
      vectorPreview,
      /** First ciphertext component — demo only; full vector stays server-side */
      encryptedSample: ev ? { ciphertext: ev.ciphertext, exponent: ev.exponent } : null,
    });
  });

  /** Public user list — no interests or vectors (privacy). */
  r.get("/get-users", authMiddleware, async (req, res) => {
    const users = await User.find({ _id: { $ne: req.userId } })
      .select("email displayName createdAt encryptedVector")
      .lean();
    const list = users.map((u) => ({
      id: u._id.toString(),
      email: u.email,
      displayName: u.displayName,
      hasProfile: Array.isArray(u.encryptedVector) && u.encryptedVector.length > 0,
    }));
    return res.json({ users: list });
  });

  r.get("/me", authMiddleware, async (req, res) => {
    const user = await User.findById(req.userId).select("-passwordHash").lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json({
      id: user._id.toString(),
      email: user.email,
      displayName: user.displayName,
      hasProfile: user.encryptedVector?.length > 0,
      interestKeys: user.interestKeys || [],
      interestLabels: (user.interestKeys || []).map((k) => INTEREST_LABELS[k] || k),
    });
  });

  r.post("/compute-similarity", authMiddleware, async (req, res) => {
    try {
      const otherId = req.body.otherUserId || req.body.userId;
      if (!otherId || String(otherId).trim() === "") {
        return res.status(400).json({ error: "otherUserId is required" });
      }
      if (String(otherId) === String(req.userId)) {
        return res.status(400).json({ error: "Select another user" });
      }

      const includeMetrics = req.body.includeMetrics !== false;

      const [me, other] = await Promise.all([User.findById(req.userId), User.findById(otherId)]);
      if (!me || !other) {
        return res.status(404).json({ error: "User not found" });
      }

      const a = me.encryptedVector;
      const b = other.encryptedVector;
      const asq = me.encryptedSquares;
      const bsq = other.encryptedSquares;

      if (!a?.length || !b?.length || a.length !== b.length || asq.length !== bsq.length) {
        return res.status(400).json({
          error: "Both users need profiles with the same vector length",
        });
      }

      if (!includeMetrics) {
        const encryptedSSED = await computeEncryptedSSEDOnly(me, other, crypto);
        return res.json({
          encryptedSSED,
          note: "SSED is returned under encryption. Call /decrypt-result to reveal the distance (trusted crypto).",
        });
      }

      const cached = getCachedPair(req.userId, otherId);
      if (cached) {
        const percent = ssedToSimilarityPercent(cached.ssed);
        const tier = similarityTier(percent);
        return res.json({
          encryptedSSED: cached.encryptedSSED,
          note: "SSED is returned under encryption. Cached decrypted metrics included.",
          cached: true,
          ssed: cached.ssed,
          similarityPercent: Math.round(percent * 100) / 100,
          similarityTier: tier,
          statusLabel: tierLabel(tier),
        });
      }

      const { encryptedSSED, ssed } = await computeDecryptedSSED(me, other, crypto);
      setCachedPair(req.userId, otherId, { encryptedSSED, ssed });

      const percent = ssedToSimilarityPercent(ssed);
      const tier = similarityTier(percent);

      return res.json({
        encryptedSSED,
        note: "Homomorphic SSED computed; decrypted metrics for display (trusted crypto service).",
        cached: false,
        ssed,
        similarityPercent: Math.round(percent * 100) / 100,
        similarityTier: tier,
        statusLabel: tierLabel(tier),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Similarity computation failed" });
    }
  });

  async function runTopMatches(req, res, defaultLimit) {
    try {
      const limit = Math.min(20, Math.max(1, Number(req.query.limit) || defaultLimit));
      const me = await User.findById(req.userId);
      if (!me?.encryptedVector?.length) {
        return res.status(400).json({ error: "Set your encrypted profile first" });
      }

      const others = await User.find({
        _id: { $ne: req.userId },
        encryptedVector: { $exists: true, $not: { $size: 0 } },
      }).lean();

      const rows = [];
      for (const o of others) {
        if (o.encryptedVector.length !== me.encryptedVector.length) continue;

        let ssed;
        let encryptedSSED;
        const hit = getCachedPair(req.userId, o._id);
        if (hit) {
          ssed = hit.ssed;
          encryptedSSED = hit.encryptedSSED;
        } else {
          const out = await computeDecryptedSSED(me, o, crypto);
          ssed = out.ssed;
          encryptedSSED = out.encryptedSSED;
          setCachedPair(req.userId, o._id, { encryptedSSED, ssed });
        }

        const pct = ssedToSimilarityPercent(ssed);
        rows.push({
          userId: o._id.toString(),
          displayName: o.displayName || o.email,
          email: o.email,
          similarityPercent: Math.round(pct * 100) / 100,
          ssed,
          interestLabels: keysToLabelString(o.interestKeys || []),
        });
      }

      rows.sort((a, b) => b.similarityPercent - a.similarityPercent);
      return res.json({ matches: rows.slice(0, limit) });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "top-matches failed" });
    }
  }

  r.get("/top-matches", authMiddleware, (req, res) => runTopMatches(req, res, 3));
  r.get("/recommendations", authMiddleware, (req, res) => runTopMatches(req, res, 5));

  r.post("/decrypt-result", authMiddleware, async (req, res) => {
    try {
      const enc = req.body.encrypted ?? req.body.encryptedSSED;
      if (!enc || enc.ciphertext == null) {
        return res.status(400).json({ error: "encrypted object is required" });
      }
      const plaintext = await crypto.decryptResult(enc);
      const ssed = Number(plaintext);
      const percent = ssedToSimilarityPercent(ssed);
      const tier = similarityTier(percent);
      return res.json({
        plaintext: String(plaintext),
        similarityPercent: Math.round(percent * 100) / 100,
        similarityTier: tier,
        statusLabel: tierLabel(tier),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Decryption failed" });
    }
  });

  r.post("/decrypt-result-split", authMiddleware, async (req, res) => {
    try {
      const enc = req.body.encrypted ?? req.body.encryptedSSED;
      if (!enc || enc.ciphertext == null) {
        return res.status(400).json({ error: "encrypted object is required" });
      }
      const out = await crypto.decryptTwoStep(enc);
      const ssed = Number(out.plaintext);
      const percent = ssedToSimilarityPercent(ssed);
      const tier = similarityTier(percent);
      return res.json({
        plaintext: String(out.plaintext),
        cLambdaModNsq: String(out.cLambdaModNsq),
        similarityPercent: Math.round(percent * 100) / 100,
        similarityTier: tier,
        statusLabel: tierLabel(tier),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Split decryption failed" });
    }
  });

  return r;
}
