const prisma = require('../config/db');
const { generateChallenge } = require('../services/llmService');

const getLatestChallenge = async (req, res) => {
  try {
    const latestChallenge = await prisma.challenge.findFirst({
      orderBy: { createdAt: 'desc' },
      include: {
        voiceConfig: true,
        writingConfig: true,
      }
    });

    if (!latestChallenge) {
      return res.status(404).json({ success: false, error: 'No challenges found' });
    }

    res.json({ success: true, data: latestChallenge });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const getChallenges = async (req, res) => {
  try {
    const { type, difficulty, limit = 10, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    const where = {};
    if (type) where.type = type;
    if (difficulty) where.difficulty = difficulty;

    const challenges = await prisma.challenge.findMany({
      where,
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        voiceConfig: true,
        writingConfig: true,
      }
    });

    res.json({ success: true, data: challenges });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const getChallengeById = async (req, res) => {
  try {
    const { id } = req.params;
    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: {
        voiceConfig: true,
        writingConfig: true,
      }
    });

    if (!challenge) {
      return res.status(404).json({ success: false, error: 'Challenge not found' });
    }

    res.json({ success: true, data: challenge });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const createChallenge = async (req, res) => {
  try {
    const {
      title, description, type, difficulty, createdBy, evaluationMode, deadline,
      voiceConfig, writingConfig
    } = req.body;

    const challenge = await prisma.challenge.create({
      data: {
        title,
        description,
        type,
        difficulty,
        createdBy: createdBy || 'host',
        isAiGenerated: false,
        evaluationMode: evaluationMode || 'host',
        deadline: deadline ? new Date(deadline) : null,
        ...(type === 'voice' && voiceConfig ? {
          voiceConfig: { create: voiceConfig }
        } : {}),
        ...(type === 'writing' && writingConfig ? {
          writingConfig: { create: writingConfig }
        } : {})
      },
      include: {
        voiceConfig: true,
        writingConfig: true,
      }
    });

    res.status(201).json({ success: true, data: challenge });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const triggerAIGeneration = async (req, res) => {
  try {
    const challenge = await generateChallenge();
    res.status(201).json({ success: true, data: challenge, message: 'AI Challenge successfully generated.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  getChallenges,
  getLatestChallenge,
  getChallengeById,
  createChallenge,
  triggerAIGeneration
};
