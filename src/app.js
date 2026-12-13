const express = require('express');
const path = require('path');

const loggerMiddleware = require('./middlewares/logger.middleware');
const JsonRepository = require('./repositories/JsonRepository');

const TaskService = require('./services/TaskService');
const AuthService = require('./services/AuthService');
const GroupService = require('./services/GroupService');
const PostService = require('./services/PostService');
const ClassroomService = require('./services/ClassroomService');
const AssignmentService = require('./services/AssignmentService');
const ExamResultService = require('./services/ExamResultService');
const ReportService = require('./services/ReportService');
const StudyCatalogService = require('./services/StudyCatalogService');

const TaskController = require('./controllers/TaskController');
const createTaskRouter = require('./routes/task.routes');
const createClassroomRouter = require('./routes/classroom.routes');
const createAssignmentRouter = require('./routes/assignment.routes');
const createExamResultRouter = require('./routes/examResult.routes');
const createReportRouter = require('./routes/report.routes');

const app = express();

app.use(express.json());
app.use(loggerMiddleware);

// JSON veri depoları
const taskRepository = new JsonRepository(path.join(__dirname, '../data/tasks.json'));
const userRepository = new JsonRepository(path.join(__dirname, '../data/users.json'));
const groupRepository = new JsonRepository(path.join(__dirname, '../data/groups.json'));
const postRepository = new JsonRepository(path.join(__dirname, '../data/posts.json'));
const classroomRepository = new JsonRepository(path.join(__dirname, '../data/classrooms.json'));
const assignmentRepository = new JsonRepository(path.join(__dirname, '../data/assignments.json'));
const examResultRepository = new JsonRepository(path.join(__dirname, '../data/exam-results.json'));
const catalogRepository = new JsonRepository(path.join(__dirname, '../data/catalog.json'));
const trialRepository = new JsonRepository(path.join(__dirname, '../data/trials.json'));

// Servisler
const taskService = new TaskService(taskRepository);
const authService = new AuthService(userRepository);
const groupService = new GroupService(groupRepository, authService);
const postService = new PostService(postRepository);
const classroomService = new ClassroomService(
  classroomRepository,
  userRepository,
  assignmentRepository
);
const assignmentService = new AssignmentService(
  assignmentRepository,
  userRepository,
  classroomRepository
);
const examResultService = new ExamResultService(
  examResultRepository,
  userRepository,
  classroomRepository
);
const reportService = new ReportService({
  taskRepository,
  assignmentRepository,
  classroomRepository,
  examResultRepository,
  userRepository
});
const studyCatalogService = new StudyCatalogService(catalogRepository, trialRepository);

// Görevler (/api/tasks)
const taskController = new TaskController(taskService);
app.use('/api/tasks', createTaskRouter(taskController));

// Sınıflar, Ödevler, Deneme Sonuçları ve Raporlar
app.use('/api/classrooms', createClassroomRouter(classroomService));
app.use('/api/assignments', createAssignmentRouter(assignmentService));
app.use('/api/exam-results', createExamResultRouter(examResultService));
app.use('/api/reports', createReportRouter(reportService));

// Müfredat, Ders, Konu ve Alt Konu Yönetimi (/api/curriculum)
app.post('/api/curriculum/import', (req, res) => {
  const replace = req.query.replace === 'true';
  const updatedState = studyCatalogService.importCatalog(req.body, { replace });
  return res.status(200).json({
    success: true,
    message: 'Mufredat verisi ice aktarildi.',
    data: updatedState
  });
});

app.get('/api/curriculum/exams', (req, res) => {
  return res.status(200).json({ success: true, data: studyCatalogService.getExams() });
});

const handleCreateExam = (req, res) => {
  const { code, name } = req.body || {};
  if (!code || !String(code).trim() || !name || !String(name).trim()) {
    return res.status(400).json({
      success: false,
      message: 'code ve name alanlari zorunludur.'
    });
  }
  const created = studyCatalogService.addExam(req.body);
  return res.status(201).json({ success: true, data: created });
};

app.post('/api/curriculum/Exam', handleCreateExam);
app.post('/api/curriculum/exams', handleCreateExam);

app.get('/api/curriculum/exams/:examCode/countdown', (req, res) => {
  return res.status(200).json({
    success: true,
    data: studyCatalogService.getExamCountdown(req.params.examCode)
  });
});

app.get('/api/curriculum/exams/:examCode/courses', (req, res) => {
  return res.status(200).json({
    success: true,
    data: studyCatalogService.getCoursesByExam(req.params.examCode)
  });
});

app.post('/api/curriculum/exams/:examCode/courses', (req, res) => {
  if (!req.body || !req.body.name || !String(req.body.name).trim()) {
    return res.status(400).json({ success: false, message: 'name alani zorunludur.' });
  }
  const created = studyCatalogService.addCourse(req.params.examCode, req.body);
  if (!created) {
    return res.status(404).json({ success: false, message: 'Sinav bulunamadi.' });
  }
  return res.status(201).json({ success: true, data: created });
});

app.get('/api/curriculum/exams/:examCode/courses/:courseId/topics', (req, res) => {
  return res.status(200).json({
    success: true,
    data: studyCatalogService.getTopicsByCourse(req.params.examCode, req.params.courseId)
  });
});

app.post('/api/curriculum/exams/:examCode/courses/:courseId/topics', (req, res) => {
  if (!req.body || !req.body.title || !String(req.body.title).trim()) {
    return res.status(400).json({ success: false, message: 'title alani zorunludur.' });
  }
  const created = studyCatalogService.addTopic(req.params.examCode, req.params.courseId, req.body);
  if (!created) {
    return res.status(404).json({ success: false, message: 'Sinav veya ders bulunamadi.' });
  }
  return res.status(201).json({ success: true, data: created });
});

app.get('/api/curriculum/students/:username/topics/status', (req, res) => {
  const state = studyCatalogService.getState();
  const key = String(req.params.username || '').toLowerCase();
  const bucket = (state.studentData && state.studentData[key]) || {};
  const topicStatus = bucket.topicStatus || {};

  const curriculumWithStatus = (state.exams || []).map((exam) => ({
    code: exam.code,
    name: exam.name,
    courses: (exam.courses || []).map((course) => ({
      id: course.id,
      name: course.name,
      topics: (course.topics || []).map((topic) => ({
        id: topic.id,
        title: topic.title,
        subtopics: topic.subtopics || [],
        status: topicStatus[topic.id] || 'not_started'
      }))
    }))
  }));

  return res.status(200).json({
    success: true,
    username: req.params.username,
    topicStatus,
    curriculumWithStatus
  });
});

app.post('/api/curriculum/students/:username/topics/:topicId/status', (req, res) => {
  const result = studyCatalogService.setTopicStatus(
    req.params.username,
    req.params.topicId,
    (req.body || {}).status
  );
  if (result.error) {
    return res.status(result.status).json({ success: false, message: result.error });
  }
  return res.status(200).json({ success: true, data: result });
});

app.post('/api/curriculum/students/:username/questions', (req, res) => {
  const created = studyCatalogService.addQuestion(req.params.username, req.body);
  return res.status(201).json({ success: true, data: created });
});

app.get('/api/curriculum/students/:username/questions', (req, res) => {
  const onlyShared = req.query.onlyShared === 'true';
  const items = studyCatalogService.getQuestions(
    req.params.username,
    req.query.topicId || null,
    onlyShared
  );
  return res.status(200).json({ success: true, count: items.length, data: items });
});

app.post('/api/curriculum/students/:username/tips', (req, res) => {
  const created = studyCatalogService.addTip(req.params.username, req.body);
  return res.status(201).json({ success: true, data: created });
});

app.get('/api/curriculum/students/:username/tips', (req, res) => {
  const items = studyCatalogService.getTips(req.params.username, req.query.topicId || null);
  return res.status(200).json({ success: true, count: items.length, data: items });
});

app.post('/api/curriculum/students/:username/notes', (req, res) => {
  const created = studyCatalogService.createNote(req.params.username, req.body);
  return res.status(201).json({ success: true, data: created });
});

app.get('/api/curriculum/students/:username/notes', (req, res) => {
  const items = studyCatalogService.getNotes(req.params.username);
  return res.status(200).json({ success: true, count: items.length, data: items });
});

app.put('/api/curriculum/students/:username/notes/:noteId', (req, res) => {
  const updated = studyCatalogService.updateNote(req.params.username, req.params.noteId, req.body);
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Not bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: updated });
});

app.delete('/api/curriculum/students/:username/notes/:noteId', (req, res) => {
  const deleted = studyCatalogService.deleteNote(req.params.username, req.params.noteId);
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Not bulunamadi.' });
  }
  return res.status(200).json({ success: true, message: 'Not silindi.' });
});

app.post('/api/curriculum/students/:username/trials', (req, res) => {
  const created = studyCatalogService.addTrialExam(req.params.username, req.body);
  return res.status(201).json({ success: true, data: created });
});

app.get('/api/curriculum/students/:username/trials/stats', (req, res) => {
  const stats = studyCatalogService.getTrialStats(req.params.username);
  return res.status(200).json({ success: true, data: stats });
});

app.put('/api/curriculum/trials/:id', (req, res) => {
  const updated = studyCatalogService.updateTrialExam(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Deneme kaydi bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: updated });
});

app.delete('/api/curriculum/trials/:id', (req, res) => {
  const deleted = studyCatalogService.deleteTrialExam(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Deneme kaydi bulunamadi.' });
  }
  return res.status(200).json({ success: true, message: 'Deneme kaydi silindi.' });
});

// Aday & Öğretmen Kayıt / Giriş (/api/auth)
app.get('/api/auth/users', (req, res) => {
  return res.status(200).json({ success: true, data: authService.getAllUsers() });
});

app.get('/api/auth/users/:id', (req, res) => {
  const user = authService.getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'Kullanici bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: user });
});

app.put('/api/auth/users/:id', (req, res) => {
  const result = authService.updateProfile(req.params.id, req.body || {});
  if (result.error) {
    return res.status(result.status).json({ success: false, message: result.error });
  }
  return res.status(200).json({
    success: true,
    message: 'Profil/sinav bilgisi guncellendi.',
    data: result.user
  });
});

app.post('/api/auth/register', (req, res) => {
  const result = authService.register(req.body);
  if (result.error) {
    return res.status(result.status).json({ success: false, message: result.error });
  }
  return res.status(result.status).json({
    success: true,
    message: 'Kayit basarili.',
    data: result.user
  });
});

app.post('/api/auth/login', (req, res) => {
  const result = authService.login(req.body);
  if (result.error) {
    return res.status(result.status).json({ success: false, message: result.error });
  }
  return res.status(result.status).json({
    success: true,
    message: 'Giris basarili.',
    data: result.user
  });
});

// Takım / Çalışma Grupları (/api/groups)
app.get('/api/groups', (req, res) => {
  const groups = groupService.getAllGroups(req.query.examType || null);
  return res.status(200).json({ success: true, count: groups.length, data: groups });
});

app.get('/api/groups/:id', (req, res) => {
  const group = groupService.getGroupById(req.params.id);
  if (!group) {
    return res.status(404).json({ success: false, message: 'Grup bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: group });
});

app.post('/api/groups', (req, res) => {
  const { name } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, message: 'name alani zorunludur.' });
  }
  const group = groupService.createGroup(req.body);
  return res.status(201).json({ success: true, data: group });
});

app.post('/api/groups/:id/join', (req, res) => {
  const { username } = req.body || {};
  if (!username || !String(username).trim()) {
    return res.status(400).json({ success: false, message: 'username alani zorunludur.' });
  }
  const updated = groupService.joinGroup(req.params.id, username);
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Grup bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: updated });
});

app.get('/api/groups/:id/leaderboard', (req, res) => {
  const board = groupService.getGroupLeaderboard(req.params.id);
  if (!board) {
    return res.status(404).json({ success: false, message: 'Grup bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: board });
});

// Sınava Özel Ortak Blog / Soru-Fikir Paylaşımı (/api/posts)
app.get('/api/posts', (req, res) => {
  const posts = postService.getAllPosts({
    examType: req.query.examType,
    category: req.query.category
  });
  return res.status(200).json({ success: true, count: posts.length, data: posts });
});

app.post('/api/posts', (req, res) => {
  const { title, content } = req.body || {};
  if (!title || !content) {
    return res.status(400).json({ success: false, message: 'title ve content zorunludur.' });
  }
  const post = postService.createPost(req.body);
  return res.status(201).json({ success: true, data: post });
});

app.post('/api/posts/:id/like', (req, res) => {
  const liked = postService.likePost(req.params.id);
  if (!liked) {
    return res.status(404).json({ success: false, message: 'Gonderi bulunamadi.' });
  }
  return res.status(200).json({ success: true, data: liked });
});

app.get('/', (req, res) => {
  return res.status(200).json({
    success: true,
    app: 'StudyWith API',
    message: 'StudyWith Backend servisi calisiyor'
  });
});

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Istenen kaynak bulunamadi.'
  });
});

module.exports = app;