const express = require('express');

function createReportRouter(reportService) {
  const router = express.Router();

  router.get('/completed', (req, res) => {
    try {
      const data = reportService.getCompletedReport(req.query);
      res.status(200).json({ success: true, data });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/pending', (req, res) => {
    try {
      const data = reportService.getPendingReport(req.query);
      res.status(200).json({ success: true, data });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/summary', (req, res) => {
    try {
      const data = reportService.getSummaryReport();
      res.status(200).json({ success: true, data });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/teacher/:teacherId', (req, res) => {
    try {
      const data = reportService.getTeacherReport(req.params.teacherId);
      res.status(200).json({ success: true, data });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  return router;
}

module.exports = createReportRouter;