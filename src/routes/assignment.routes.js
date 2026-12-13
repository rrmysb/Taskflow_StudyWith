const express = require('express');

function createAssignmentRouter(assignmentService) {
  const router = express.Router();

  router.post('/', (req, res) => {
    try {
      const created = assignmentService.createAssignment(req.body);
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.post('/bulk-class', (req, res) => {
    try {
      const result = assignmentService.assignToClassroom(req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/', (req, res) => {
    const list = assignmentService.getAllAssignments(req.query);
    res.status(200).json({ success: true, count: list.length, data: list });
  });

  router.get('/submissions', (req, res) => {
    try {
      const tracking = assignmentService.getSubmissionTracking(req.query);
      res.status(200).json({ success: true, data: tracking });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    try {
      const assignment = assignmentService.getAssignmentById(req.params.id);
      res.status(200).json({ success: true, data: assignment });
    } catch (err) {
      res.status(err.statusCode || 404).json({ success: false, message: err.message });
    }
  });

  const handleSubmit = (req, res) => {
    try {
      const updated = assignmentService.submitAssignment(req.params.id, req.body || {});
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  };

  router.post('/:id/submit', handleSubmit);
  router.put('/:id/submit', handleSubmit);

  const handleReview = (req, res) => {
    try {
      const updated = assignmentService.reviewAssignment(req.params.id, req.body || {});
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  };

  router.post('/:id/review', handleReview);
  router.put('/:id/review', handleReview);

  router.put('/:id', (req, res) => {
    try {
      const updated = assignmentService.updateAssignment(req.params.id, req.body);
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const teacherId = (req.body && req.body.teacherId) || req.query.teacherId;
      const result = assignmentService.deleteAssignment(req.params.id, teacherId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  return router;
}

module.exports = createAssignmentRouter;