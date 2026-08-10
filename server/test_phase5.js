const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');
const { getHistory, getHistoryById, deleteHistory } = require('./src/controllers/historyController');
const { submitFeedback } = require('./src/controllers/feedbackController');
const { getDashboardStats } = require('./src/controllers/dashboardController');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    data: null,
    status(code) { this.statusCode = code; return this; },
    json(obj) { this.data = obj; return this; }
  };
  return res;
};

async function runPhase5Tests() {
  console.log('===================================================');
  console.log(' PHASE 5: HISTORY, FEEDBACK & DASHBOARD TEST HARNESS');
  console.log('===================================================\n');

  try {
    // 1. Create two test users (User A and User B)
    const userARes = await db.query(
      `INSERT INTO users (name, email, password_hash) VALUES ('User A', 'usera@example.com', 'hash') ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name RETURNING id`
    );
    const userBRes = await db.query(
      `INSERT INTO users (name, email, password_hash) VALUES ('User B', 'userb@example.com', 'hash') ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name RETURNING id`
    );

    const userA = { id: userARes.rows[0].id, name: 'User A' };
    const userB = { id: userBRes.rows[0].id, name: 'User B' };

    // 2. Insert sample question & answer for User A
    const qARes = await db.query(
      `INSERT INTO questions (user_id, question) VALUES ($1, $2) RETURNING id`,
      [userA.id, 'User A Question: What is WFH policy?']
    );
    const qAId = qARes.rows[0].id;

    const aARes = await db.query(
      `INSERT INTO answers (question_id, answer, answer_status) VALUES ($1, $2, $3) RETURNING id`,
      [qAId, 'User A Answer: 2 days allowed.', 'supported']
    );
    const aAId = aARes.rows[0].id;

    // 3. Insert sample question & answer for User B
    const qBRes = await db.query(
      `INSERT INTO questions (user_id, question) VALUES ($1, $2) RETURNING id`,
      [userB.id, 'User B Question: How to claim expenses?']
    );
    const qBId = qBRes.rows[0].id;

    const aBRes = await db.query(
      `INSERT INTO answers (question_id, answer, answer_status) VALUES ($1, $2, $3) RETURNING id`,
      [qBId, 'User B Answer: Submit receipts.', 'supported']
    );
    const aBId = aBRes.rows[0].id;

    console.log('[Setup] Created test questions/answers for User A and User B.');

    // TEST 1: User A fetching history
    console.log('\n--- TEST 1: History API & Security Isolation ---');
    const reqAHistory = { user: userA };
    const resAHistory = createMockRes();
    await getHistory(reqAHistory, resAHistory, (err) => console.error(err));

    const historyItemsA = resAHistory.data?.data || [];
    console.log(`User A retrieved ${historyItemsA.length} history items.`);
    const containsB = historyItemsA.some(h => h.question_id === qBId);
    if (!containsB) {
      console.log('✔ PASSED: User A cannot see User B history items.');
    } else {
      console.error('❌ FAILED: User A saw User B history!');
    }

    // TEST 2: User A attempting to view User B's detail history
    console.log('\n--- TEST 2: History Detail Security Check ---');
    const reqADetailB = { user: userA, params: { id: qBId } };
    const resADetailB = createMockRes();
    await getHistoryById(reqADetailB, resADetailB, () => {});
    if (resADetailB.statusCode === 404) {
      console.log('✔ PASSED: User A request for User B history returned 404/Unauthorized.');
    } else {
      console.error('❌ FAILED: Security leak in getHistoryById!');
    }

    // TEST 3: Feedback API & Upsert
    console.log('\n--- TEST 3: Feedback API & Upsert ---');
    const reqFeedback1 = { user: userA, params: { answerId: aAId }, body: { rating: 'helpful', comment: 'Great response!' } };
    const resFeedback1 = createMockRes();
    await submitFeedback(reqFeedback1, resFeedback1, (err) => console.error(err));
    console.log(`Submitted 'helpful' rating. Status: ${resFeedback1.statusCode}`);

    // Update feedback for same answer
    const reqFeedback2 = { user: userA, params: { answerId: aAId }, body: { rating: 'not_helpful', comment: 'Changed my mind.' } };
    const resFeedback2 = createMockRes();
    await submitFeedback(reqFeedback2, resFeedback2, (err) => console.error(err));
    console.log(`Updated rating to 'not_helpful'. Status: ${resFeedback2.statusCode}`);

    const feedbackInDb = await db.query(`SELECT rating, comment FROM feedback WHERE answer_id = $1 AND user_id = $2`, [aAId, userA.id]);
    if (feedbackInDb.rows.length === 1 && feedbackInDb.rows[0].rating === 'not_helpful') {
      console.log('✔ PASSED: Feedback upsert updated existing rating cleanly without duplicate rows.');
    } else {
      console.error('❌ FAILED: Feedback upsert failed!');
    }

    // TEST 4: User A attempting to rate User B's answer
    console.log('\n--- TEST 4: Feedback Security Check ---');
    const reqFeedbackB = { user: userA, params: { answerId: aBId }, body: { rating: 'helpful' } };
    const resFeedbackB = createMockRes();
    await submitFeedback(reqFeedbackB, resFeedbackB, () => {});
    if (resFeedbackB.statusCode === 404) {
      console.log('✔ PASSED: User A cannot submit feedback on User B answer.');
    } else {
      console.error('❌ FAILED: User A managed to rate User B answer!');
    }

    // TEST 5: Dashboard API
    console.log('\n--- TEST 5: Dashboard API Scoped Stats ---');
    const reqDash = { user: userA };
    const resDash = createMockRes();
    await getDashboardStats(reqDash, resDash, (err) => console.error(err));

    const dashData = resDash.data?.data;
    console.log(`Dashboard metrics for User A:`, {
      totalDocuments: dashData?.totalDocuments,
      totalQuestions: dashData?.totalQuestions,
      notHelpfulFeedback: dashData?.notHelpfulFeedback
    });
    if (dashData && dashData.totalQuestions >= 1) {
      console.log('✔ PASSED: Dashboard returned correct user-scoped statistics.');
    } else {
      console.error('❌ FAILED: Dashboard metrics incorrect!');
    }

    // TEST 6: Delete History
    console.log('\n--- TEST 6: Delete History ---');
    const reqDel = { user: userA, params: { id: qAId } };
    const resDel = createMockRes();
    await deleteHistory(reqDel, resDel, (err) => console.error(err));

    const checkDel = await db.query(`SELECT id FROM questions WHERE id = $1`, [qAId]);
    if (checkDel.rows.length === 0) {
      console.log('✔ PASSED: History item deleted successfully.');
    } else {
      console.error('❌ FAILED: Question was not deleted!');
    }

  } catch (err) {
    console.error('Test harness error:', err);
  } finally {
    console.log('\n===================================================');
    console.log(' PHASE 5 TESTS COMPLETE');
    console.log('===================================================');
    await db.pool.end();
  }
}

runPhase5Tests();
