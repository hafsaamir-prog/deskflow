const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        interval: 'month',
        features: ['1 Tenant', '3 Users', '50 Tickets / month', 'Email Support'],
      },
      {
        id: 'pro',
        name: 'Pro',
        price: 49,
        interval: 'month',
        features: ['5 Users', '1,000 Tickets / month', 'Real-time Sockets', 'Audit Logs'],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        price: 199,
        interval: 'month',
        features: ['Unlimited Users', 'Unlimited Tickets', 'Kafka Pipeline', 'Dedicated Support'],
      },
    ],
  });
});

module.exports = router;