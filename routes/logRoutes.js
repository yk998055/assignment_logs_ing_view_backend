const express = require("express");
const router = express.Router();
const Log = require("../models/log");

router.post("/logs", async (req, res) => {
  try {
    const log = new Log(req.body);
    await log.save();
    res.status(201).json({ message: "Log saved" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/logs/search", async (req, res) => {
  try {
    const {
      level,
      message,
      resourceId,
      traceId,
      spanId,
      commit,
      parentResourceId,
      startTime,
      endTime,
      limit: limitRaw,
      skip: skipRaw,
    } = req.query;

    let query = {};

    if (level) query.level = level;
    if (resourceId) query.resourceId = resourceId;
    if (traceId) query.traceId = traceId;
    if (spanId) query.spanId = spanId;
    if (commit) query.commit = commit;
    if (parentResourceId) query["metadata.parentResourceId"] = parentResourceId;

    // full text search (basic)
    if (message) {
      query.message = { $regex: message, $options: "i" };
    }

    // date range (any combination: from-only, to-only, or both)
    const timeBounds = {};
    if (startTime) timeBounds.$gte = new Date(startTime);
    if (endTime) timeBounds.$lte = new Date(endTime);
    if (Object.keys(timeBounds).length) {
      query.timestamp = timeBounds;
    }

    const limit = Math.min(
      Math.max(parseInt(String(limitRaw), 10) || 50, 1),
      500
    );
    const skip = Math.max(parseInt(String(skipRaw), 10) || 0, 0);

    const logs = await Log.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit);

    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;