const express = require('express');

function createClassroomRouter(classroomService) {
  const router = express.Router();

  router.post('/', (req, res) => {
    try {
      const created = classroomService.createClassroom(req.body);
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.post('/join', (req, res) => {
    try {
      const { classCode, studentId } = req.body || {};
      if (!classCode || !studentId) {
        return res.status(400).json({
          success: false,
          message: 'classCode ve studentId alanlari zorunludur.'
        });
      }
      const updated = classroomService.joinClassroomByCode(classCode, studentId);
      return res.status(200).json({ success: true, data: updated });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/', (req, res) => {
    const classrooms = classroomService.getAllClassrooms(req.query);
    res.status(200).json({ success: true, count: classrooms.length, data: classrooms });
  });

  router.get('/summary', (req, res) => {
    try {
      const teacherId = req.query.teacherId || (req.body && req.body.teacherId);
      if (!teacherId) {
        return res.status(400).json({ success: false, message: 'teacherId parametresi zorunludur.' });
      }
      const summary = classroomService.getTeacherSummary(teacherId);
      res.status(200).json({ success: true, data: summary });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    try {
      const classroom = classroomService.getClassroomById(req.params.id);
      res.status(200).json({ success: true, data: classroom });
    } catch (err) {
      res.status(err.statusCode || 404).json({ success: false, message: err.message });
    }
  });

  router.post('/:id/students', (req, res) => {
    try {
      const updated = classroomService.addStudentToClassroom(req.params.id, req.body);
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.delete('/:id/students/:studentId', (req, res) => {
    try {
      const teacherId = (req.body && req.body.teacherId) || req.query.teacherId;
      const updated = classroomService.removeStudentFromClassroom(
        req.params.id,
        req.params.studentId,
        teacherId
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.get('/:id/students-progress', (req, res) => {
    try {
      const teacherId = req.query.teacherId || (req.body && req.body.teacherId);
      const report = classroomService.getStudentsProgress(req.params.id, teacherId);
      res.status(200).json({ success: true, data: report });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const teacherId = (req.body && req.body.teacherId) || req.query.teacherId;
      const result = classroomService.deleteClassroom(req.params.id, teacherId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  });

  return router;
}

module.exports = createClassroomRouter;