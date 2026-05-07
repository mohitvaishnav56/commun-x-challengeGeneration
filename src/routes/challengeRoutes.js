const express = require('express');
const { 
  getChallenges,
  getLatestChallenge,
  getChallengeById, 
  createChallenge, 
  triggerAIGeneration 
} = require('../controllers/challengeController');

const router = express.Router();

router.get('/', getChallenges);
router.get('/latest', getLatestChallenge);
router.get('/:id', getChallengeById);
router.post('/', createChallenge);
router.post('/trigger-ai', triggerAIGeneration);

module.exports = router;
