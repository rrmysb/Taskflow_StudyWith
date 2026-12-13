class ReportService {
  constructor({
    taskRepository,
    assignmentRepository,
    classroomRepository,
    examResultRepository,
    userRepository
  }) {
    this.taskRepository = taskRepository;
    this.assignmentRepository = assignmentRepository;
    this.classroomRepository = classroomRepository;
    this.examResultRepository = examResultRepository;
    this.userRepository = userRepository;
  }

  _readSafe(repo) {
    return repo && typeof repo.readAll === 'function' ? repo.readAll() : [];
  }

  _getTeacherClassIds(teacherId) {
    if (!teacherId) return null;
    const classrooms = this._readSafe(this.classroomRepository);
    return new Set(
      classrooms
        .filter((c) => String(c.teacherId) === String(teacherId))
        .map((c) => String(c.id))
    );
  }

  getCompletedReport(filters = {}) {
    let tasks = this._readSafe(this.taskRepository).filter((t) => t.status === 'completed');
    let assignments = this._readSafe(this.assignmentRepository).filter(
      (a) => a.status === 'completed'
    );

    if (filters.assignee) {
      tasks = tasks.filter((t) => String(t.assignee) === String(filters.assignee));
    }
    if (filters.teacherId) {
      const classIds = this._getTeacherClassIds(filters.teacherId);
      assignments = assignments.filter(
        (a) =>
          String(a.teacherId) === String(filters.teacherId) ||
          (a.classId !== null && a.classId !== undefined && classIds.has(String(a.classId)))
      );
    }
    if (filters.studentId) {
      assignments = assignments.filter((a) => String(a.studentId) === String(filters.studentId));
    }
    if (filters.classId) {
      assignments = assignments.filter((a) => String(a.classId) === String(filters.classId));
    }

    return {
      completedTasksCount: tasks.length,
      completedAssignmentsCount: assignments.length,
      totalCompleted: tasks.length + assignments.length,
      tasks,
      assignments
    };
  }

  getPendingReport(filters = {}) {
    let tasks = this._readSafe(this.taskRepository).filter((t) => t.status !== 'completed');
    let assignments = this._readSafe(this.assignmentRepository).filter(
      (a) => a.status !== 'completed'
    );

    if (filters.assignee) {
      tasks = tasks.filter((t) => String(t.assignee) === String(filters.assignee));
    }
    if (filters.teacherId) {
      const classIds = this._getTeacherClassIds(filters.teacherId);
      assignments = assignments.filter(
        (a) =>
          String(a.teacherId) === String(filters.teacherId) ||
          (a.classId !== null && a.classId !== undefined && classIds.has(String(a.classId)))
      );
    }
    if (filters.studentId) {
      assignments = assignments.filter((a) => String(a.studentId) === String(filters.studentId));
    }
    if (filters.classId) {
      assignments = assignments.filter((a) => String(a.classId) === String(filters.classId));
    }

    const now = new Date();
    const overdueAssignments = assignments.filter(
      (a) => a.dueDate && new Date(a.dueDate) < now
    );

    return {
      pendingTasksCount: tasks.length,
      pendingAssignmentsCount: assignments.length,
      overdueAssignmentsCount: overdueAssignments.length,
      totalPending: tasks.length + assignments.length,
      tasks,
      assignments,
      overdueAssignments
    };
  }

  getSummaryReport() {
    const tasks = this._readSafe(this.taskRepository);
    const assignments = this._readSafe(this.assignmentRepository);
    const classrooms = this._readSafe(this.classroomRepository);
    const examResults = this._readSafe(this.examResultRepository);
    const users = this._readSafe(this.userRepository);

    const now = new Date();
    const completedTasks = tasks.filter((t) => t.status === 'completed').length;
    const pendingTasks = tasks.length - completedTasks;

    const completedAssignments = assignments.filter((a) => a.status === 'completed').length;
    const inProgressAssignments = assignments.filter((a) => a.status === 'in-progress').length;
    const assignedAssignments = assignments.filter((a) => a.status === 'assigned').length;
    const overdueAssignments = assignments.filter(
      (a) => a.status !== 'completed' && a.dueDate && new Date(a.dueDate) < now
    ).length;

    const netValues = examResults
      .map((r) => Number(r.net))
      .filter((n) => !Number.isNaN(n));
    const scoreValues = examResults
      .map((r) => Number(r.score))
      .filter((n) => !Number.isNaN(n) && r.score !== null && r.score !== '');

    const avgNet =
      netValues.length > 0
        ? Number((netValues.reduce((acc, v) => acc + v, 0) / netValues.length).toFixed(2))
        : 0;
    const maxNet = netValues.length > 0 ? Math.max(...netValues) : 0;
    const avgScore =
      scoreValues.length > 0
        ? Number((scoreValues.reduce((acc, v) => acc + v, 0) / scoreValues.length).toFixed(2))
        : null;

    const taskCompletionRate =
      tasks.length > 0 ? Number(((completedTasks / tasks.length) * 100).toFixed(1)) : 0;
    const assignmentCompletionRate =
      assignments.length > 0
        ? Number(((completedAssignments / assignments.length) * 100).toFixed(1))
        : 0;

    return {
      users: {
        total: users.length,
        teachers: users.filter((u) => u.role === 'teacher').length,
        students: users.filter((u) => u.role === 'student').length
      },
      classrooms: {
        total: classrooms.length
      },
      tasks: {
        total: tasks.length,
        completed: completedTasks,
        pending: pendingTasks,
        completionRate: taskCompletionRate
      },
      assignments: {
        total: assignments.length,
        completed: completedAssignments,
        inProgress: inProgressAssignments,
        assigned: assignedAssignments,
        overdue: overdueAssignments,
        completionRate: assignmentCompletionRate
      },
      examResults: {
        total: examResults.length,
        averageNet: avgNet,
        highestNet: maxNet,
        averageScore: avgScore
      }
    };
  }

  getTeacherReport(teacherId) {
    const classrooms = this._readSafe(this.classroomRepository).filter(
      (c) => String(c.teacherId) === String(teacherId)
    );
    const assignments = this._readSafe(this.assignmentRepository).filter(
      (a) => String(a.teacherId) === String(teacherId)
    );
    const examResults = this._readSafe(this.examResultRepository);

    const studentIds = new Set();
    for (const cls of classrooms) {
      for (const sid of cls.studentIds || []) {
        studentIds.add(String(sid));
      }
    }

    const classExams = examResults.filter((r) => studentIds.has(String(r.studentId)));
    const nets = classExams.map((r) => Number(r.net)).filter((n) => !Number.isNaN(n));
    const avgNet =
      nets.length > 0 ? Number((nets.reduce((a, b) => a + b, 0) / nets.length).toFixed(2)) : 0;

    const completedAssignments = assignments.filter((a) => a.status === 'completed').length;

    return {
      teacherId: String(teacherId),
      classCount: classrooms.length,
      studentCount: studentIds.size,
      assignments: {
        total: assignments.length,
        completed: completedAssignments,
        pending: assignments.length - completedAssignments
      },
      examResults: {
        total: classExams.length,
        averageNet: avgNet
      }
    };
  }
}

module.exports = ReportService;