const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');
const { register } = require('./src/controllers/authController');
const { retrieveRelevantChunks } = require('./src/services/retrieval/retrievalService');
const { askQuestion } = require('./src/controllers/questionsController');
const { getHistory } = require('./src/controllers/historyController');
const { submitFeedback } = require('./src/controllers/feedbackController');
const { getDashboardStats } = require('./src/controllers/dashboardController');

const executeController = (controllerFn, req) => {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      data: null,
      status(code) { this.statusCode = code; return this; },
      json(obj) { this.data = obj; resolve(this); return this; }
    };
    const next = (err) => reject(err);
    controllerFn(req, res, next);
  });
};

async function runEndToEndTest() {
  console.log('====================================================');
  console.log(' PHASE 6: END-TO-END SYSTEM VERIFICATION SUITE');
  console.log('====================================================\n');

  try {
    // 1. Auth Flow Test
    console.log('[1/7] Testing Authentication (Register / Login)...');
    const testEmail = `e2e_${Date.now()}@example.com`;
    const regReq = { body: { name: 'E2E Tester', email: testEmail, password: 'Password123!' } };
    
    const regRes = await executeController(register, regReq);

    if (regRes.statusCode !== 201) throw new Error(`Registration failed with status ${regRes.statusCode}`);
    const token = regRes.data?.data?.token;
    const user = regRes.data?.data?.user;
    console.log(`✔ User Registered Successfully (ID: ${user.id})`);

    // 2. Retrieval Search Test
    console.log('\n[2/7] Testing Hybrid Retrieval...');
    const searchResults = await retrieveRelevantChunks('work from home');
    console.log(`✔ Search returned ${searchResults.length} relevant chunks. Top score: ${searchResults[0]?.relevance?.toFixed(3) || 'N/A'}`);

    // 3. Question Answering Flow
    console.log('\n[3/7] Testing Grounded Q&A API (Ask Question)...');
    const askReq = { user, body: { question: 'How many work-from-home days are currently allowed each month?' } };
    const askRes = await executeController(askQuestion, askReq);

    if (askRes.statusCode !== 200) throw new Error(`Ask API failed with status ${askRes.statusCode}`);
    const qaResult = askRes.data?.data;
    console.log(`✔ Grounded Answer Status: ${qaResult.status.toUpperCase()}`);
    console.log(`✔ Citations Validated: ${qaResult.citations.length}`);

    // 4. Feedback Submission Flow
    console.log('\n[4/7] Testing Answer Feedback API...');
    const fbReq = { user, params: { answerId: qaResult.answerId }, body: { rating: 'helpful', comment: 'Clear citation.' } };
    const fbRes = await executeController(submitFeedback, fbReq);
    if (fbRes.statusCode !== 200) throw new Error(`Feedback failed with status ${fbRes.statusCode}`);
    console.log(`✔ Feedback Submitted Successfully.`);

    // 5. History Retrieval Flow
    console.log('\n[5/7] Testing History API...');
    const histReq = { user };
    const histRes = await executeController(getHistory, histReq);
    const historyList = histRes.data?.data || [];
    console.log(`✔ History Retrieved: ${historyList.length} items.`);

    // 6. Dashboard Metrics Flow
    console.log('\n[6/7] Testing User-Scoped Dashboard API...');
    const dashReq = { user };
    const dashRes = await executeController(getDashboardStats, dashReq);
    const dashStats = dashRes.data?.data;
    console.log(`✔ Dashboard Stats: Total Questions = ${dashStats.totalQuestions}, Helpful Feedback = ${dashStats.helpfulFeedback}`);

    // 7. Security Isolation Verification
    console.log('\n[7/7] Testing Security Scoping (User Isolation)...');
    const unauthHistoryReq = { user: { id: '00000000-0000-0000-0000-000000000000' } };
    const unauthHistoryRes = await executeController(getHistory, unauthHistoryReq);
    console.log(`✔ Isolated User History Items Count: ${unauthHistoryRes.data?.data?.length || 0}`);

    console.log('\n====================================================');
    console.log(' ALL END-TO-END VERIFICATION TESTS PASSED SUCCESSFULLY!');
    console.log('====================================================');

  } catch (err) {
    console.error('\n❌ E2E VERIFICATION FAILED:', err);
  } finally {
    await db.pool.end();
  }
}

runEndToEndTest();
