import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { ConnectionRequest } from "../models/ConnectionRequest.js";
import { Connection } from "../models/Connection.js";

function sortPair(a, b) {
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? [a, b] : [b, a];
}

export function connectRoutes({ authMiddleware }) {
  const r = Router();

  /** POST /api/connect/request — body: { targetUserId, similarityPercent? } */
  r.post("/request", authMiddleware, async (req, res) => {
    try {
      const targetUserId = req.body.targetUserId;
      const similarityPercent =
        req.body.similarityPercent != null ? Number(req.body.similarityPercent) : undefined;

      if (!targetUserId || String(targetUserId).trim() === "") {
        return res.status(400).json({ error: "targetUserId is required" });
      }
      if (String(targetUserId) === String(req.userId)) {
        return res.status(400).json({ error: "Cannot connect to yourself" });
      }

      if (similarityPercent !== undefined && (!Number.isFinite(similarityPercent) || similarityPercent <= 50)) {
        return res.status(400).json({ error: "Not eligible — similarity must be above 50%" });
      }

      const target = await User.findById(targetUserId);
      if (!target) return res.status(404).json({ error: "User not found" });

      const [ua, ub] = sortPair(req.userId, targetUserId);
      const existingEdge = await Connection.findOne({ userA: ua, userB: ub });
      if (existingEdge) {
        return res.status(409).json({ error: "Already connected" });
      }

      const dup = await ConnectionRequest.findOne({
        fromUserId: req.userId,
        toUserId: targetUserId,
        status: "pending",
      });
      if (dup) {
        return res.status(409).json({ error: "Connection request already pending" });
      }

      const created = await ConnectionRequest.create({
        fromUserId: req.userId,
        toUserId: targetUserId,
        status: "pending",
      });

      return res.status(201).json({
        id: created._id.toString(),
        message: "Connection request sent",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to send request" });
    }
  });

  /** Incoming pending requests for current user */
  r.get("/incoming", authMiddleware, async (req, res) => {
    const list = await ConnectionRequest.find({ toUserId: req.userId, status: "pending" })
      .sort({ createdAt: -1 })
      .populate("fromUserId", "email displayName")
      .lean();

    const requests = list.map((row) => ({
      id: row._id.toString(),
      createdAt: row.createdAt,
      fromUser: {
        id: row.fromUserId._id.toString(),
        email: row.fromUserId.email,
        displayName: row.fromUserId.displayName || row.fromUserId.email,
      },
    }));

    return res.json({ requests });
  });

  r.get("/pending-count", authMiddleware, async (req, res) => {
    const count = await ConnectionRequest.countDocuments({
      toUserId: req.userId,
      status: "pending",
    });
    return res.json({ count });
  });

  /** POST /api/connect/respond/:requestId body: { action: "accept" | "reject" } */
  r.post("/respond/:requestId", authMiddleware, async (req, res) => {
    try {
      const { requestId } = req.params;
      const action = req.body.action;

      if (!["accept", "reject"].includes(action)) {
        return res.status(400).json({ error: 'action must be "accept" or "reject"' });
      }
      if (!mongoose.Types.ObjectId.isValid(requestId)) {
        return res.status(400).json({ error: "Invalid request id" });
      }

      const requestDoc = await ConnectionRequest.findById(requestId);
      if (!requestDoc) return res.status(404).json({ error: "Request not found" });
      if (String(requestDoc.toUserId) !== String(req.userId)) {
        return res.status(403).json({ error: "Not your request to answer" });
      }
      if (requestDoc.status !== "pending") {
        return res.status(400).json({ error: "Request already handled" });
      }

      if (action === "reject") {
        requestDoc.status = "rejected";
        await requestDoc.save();
        return res.json({ message: "Request rejected" });
      }

      requestDoc.status = "accepted";
      await requestDoc.save();

      const [ua, ub] = sortPair(requestDoc.fromUserId, requestDoc.toUserId);
      try {
        await Connection.create({ userA: ua, userB: ub });
      } catch (e) {
        if (e.code !== 11000) throw e;
      }

      return res.json({ message: "Connected successfully" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to respond" });
    }
  });

  /** List mutual connections */
  r.get("/list", authMiddleware, async (req, res) => {
    const uid = req.userId;
    const edges = await Connection.find({
      $or: [{ userA: uid }, { userB: uid }],
    })
      .sort({ createdAt: -1 })
      .lean();

    const otherIds = edges.map((e) => (String(e.userA) === String(uid) ? e.userB : e.userA));

    const users = await User.find({ _id: { $in: otherIds } })
      .select("email displayName")
      .lean();

    const byId = Object.fromEntries(users.map((u) => [u._id.toString(), u]));

    const connections = edges.map((e) => {
      const oid = String(e.userA) === String(uid) ? e.userB : e.userA;
      const u = byId[String(oid)];
      return {
        connectionId: e._id.toString(),
        user: u
          ? {
              id: u._id.toString(),
              email: u.email,
              displayName: u.displayName || u.email,
            }
          : { id: String(oid) },
        connectedAt: e.createdAt,
      };
    });

    return res.json({ connections });
  });

  return r;
}
