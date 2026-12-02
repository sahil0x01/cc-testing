// Test for the pricing toggle logic.
// Run with: node pricing-test.js

var assert = require('node:assert');
var { computePrices, PLANS } = require('./src/pricing.js');

var pass = 0;
var fail = 0;

function test(name, fn) {
  try {
    fn();
    pass++;
    console.log('  PASS  ' + name);
  } catch (err) {
    fail++;
    console.error('  FAIL  ' + name);
    console.error('        ' + err.message);
  }
}

function equal(a, b, msg) {
  assert.deepStrictEqual(a, b, msg);
}

console.log('pricing-test\n');

// ---------- monthly ----------

test('returns three plans for monthly billing', function () {
  var result = computePrices('monthly');
  equal(result.length, 3, 'should have 3 plans');
});

test('monthly Free plan costs $0/mo', function () {
  var plans = computePrices('monthly');
  var free = plans.find(function (p) { return p.id === 'free'; });
  equal(free.price, 0);
  equal(free.periodLabel, '/mo');
  equal(free.yearlySavings, null);
});

test('monthly Pro plan costs $15/mo', function () {
  var plans = computePrices('monthly');
  var pro = plans.find(function (p) { return p.id === 'pro'; });
  equal(pro.price, 15);
  equal(pro.periodLabel, '/mo');
  equal(pro.yearlySavings, null);
});

test('monthly Team plan costs $50/mo', function () {
  var plans = computePrices('monthly');
  var team = plans.find(function (p) { return p.id === 'team'; });
  equal(team.price, 50);
  equal(team.periodLabel, '/mo');
  equal(team.yearlySavings, null);
});

// ---------- yearly ----------

test('returns three plans for yearly billing', function () {
  var result = computePrices('yearly');
  equal(result.length, 3, 'should have 3 plans');
});

test('yearly Free plan costs $0/yr', function () {
  var plans = computePrices('yearly');
  var free = plans.find(function (p) { return p.id === 'free'; });
  equal(free.price, 0);
  equal(free.periodLabel, '/yr');
  equal(free.yearlySavings, null);
});

test('yearly Pro plan costs $150/yr with savings message', function () {
  var plans = computePrices('yearly');
  var pro = plans.find(function (p) { return p.id === 'pro'; });
  equal(pro.price, 150);
  equal(pro.periodLabel, '/yr');
  equal(pro.yearlySavings, 'Save $30 per year');
});

test('yearly Team plan costs $500/yr with savings message', function () {
  var plans = computePrices('yearly');
  var team = plans.find(function (p) { return p.id === 'team'; });
  equal(team.price, 500);
  equal(team.periodLabel, '/yr');
  equal(team.yearlySavings, 'Save $100 per year');
});

// ---------- plan structure ----------

test('each plan has id, name, desc, price, periodLabel, features, yearlySavings', function () {
  var plans = computePrices('monthly');
  plans.forEach(function (p) {
    equal(typeof p.id, 'string');
    equal(typeof p.name, 'string');
    equal(typeof p.desc, 'string');
    equal(typeof p.price, 'number');
    equal(typeof p.periodLabel, 'string');
    equal(Array.isArray(p.features), true);
    // yearlySavings can be null or string
  });
});

test('Free plan has 3 features', function () {
  var plans = computePrices('monthly');
  var free = plans.find(function (p) { return p.id === 'free'; });
  equal(free.features.length, 3);
});

test('Pro plan has 5 features', function () {
  var plans = computePrices('monthly');
  var pro = plans.find(function (p) { return p.id === 'pro'; });
  equal(pro.features.length, 5);
});

test('Team plan has 6 features', function () {
  var plans = computePrices('monthly');
  var team = plans.find(function (p) { return p.id === 'team'; });
  equal(team.features.length, 6);
});

// ---------- toggle ----------

test('toggling from monthly to yearly changes prices', function () {
  var monthly = computePrices('monthly');
  var yearly = computePrices('yearly');
  // Free stays $0
  equal(monthly[0].price, 0);
  equal(yearly[0].price, 0);
  // Pro: 15/mo vs 150/yr
  equal(monthly[1].price, 15);
  equal(yearly[1].price, 150);
  // Team: 50/mo vs 500/yr
  equal(monthly[2].price, 50);
  equal(yearly[2].price, 500);
});

// ---------- summary ----------

console.log('\n' + (pass + fail) + ' tests, ' + pass + ' passed, ' + fail + ' failed' + (fail > 0 ? ' ***' : ''));
process.exit(fail > 0 ? 1 : 0);