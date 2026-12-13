const express = require('express');

function createExamResultRouter(examResultService) {
  const router = express.Router();

  router.post('/', (req, res) => {
    try {
      const created = examResultService.create(req.body);
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/', (req, res) => {
    try {
      const list = examResultService.list(req.query);
      if (list && Array.isArray(list.results)) {
        return res.status(200).json({
          success: true,
          count: list.results.length,
          data: list.results,
          summary: list.summary
        });
      }
      res.status(200).json({ success: true, count: list.length, data: list });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/summary', (req, res) => {
    try {
      if (typeof examResultService.getSummary === 'function') {
        const summary = examResultService.getSummary(req.query);
        return res.status(200).json({ success: true, data: summary });
      }
      const list = examResultService.list(req.query);
      return res.status(200).json({ success: true, count: list.length, data: list });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    try {
      const item = examResultService.getById(req.params.id);
      res.status(200).json({ success: true, data: item });
    } catch (err) {
      res.status(err.statusCode || 404).json({ success: false, message: err.message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const updated = examResultService.update(req.params.id, req.body);
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const result = examResultService.remove(req.params.id);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      res.status(err.statusCode || 404).json({ success: false, message: err.message });
    }
  });

  return router;
}

module.exports = createExamResultRouter;