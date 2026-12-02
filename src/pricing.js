(function () {
  'use strict';

  var PLANS = [
    {
      id: 'free',
      name: 'Free',
      desc: 'Get started with basic features for personal use.',
      monthly: 0,
      yearly: 0,
      features: [
        'Up to 5 projects',
        'Basic task management',
        'Email support',
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      desc: 'Power features for professionals and small teams.',
      monthly: 15,
      yearly: 150,
      features: [
        'Unlimited projects',
        'Advanced task management',
        'Priority email support',
        'Collaboration tools',
        'File attachments',
      ],
    },
    {
      id: 'team',
      name: 'Team',
      desc: 'Everything your organisation needs to stay in sync.',
      monthly: 50,
      yearly: 500,
      features: [
        'Everything in Pro',
        'Admin console',
        'SSO / SAML',
        'Audit logs',
        'Dedicated account manager',
        '99.9% SLA',
      ],
    },
  ];

  /**
   * Returns plan prices for the given billing period.
   * @param {string} billing - 'monthly' or 'yearly'
   * @returns {{ id: string, name: string, desc: string, price: number, periodLabel: string, features: string[], yearlySavings: string|null }[]}
   */
  function computePrices(billing) {
    var periodLabel = billing === 'yearly' ? '/yr' : '/mo';
    return PLANS.map(function (plan) {
      var price = billing === 'yearly' ? plan.yearly : plan.monthly;
      var yearlySavings = null;
      if (billing === 'yearly' && plan.monthly > 0) {
        var saved = plan.monthly * 12 - plan.yearly;
        yearlySavings = 'Save $' + saved + ' per year';
      }
      return {
        id: plan.id,
        name: plan.name,
        desc: plan.desc,
        price: price,
        periodLabel: periodLabel,
        features: plan.features,
        yearlySavings: yearlySavings,
      };
    });
  }

  // Export for both browser and Node.js
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { computePrices: computePrices, PLANS: PLANS };
  } else {
    window.computePrices = computePrices;
    window.PLANS = PLANS;
  }
})();