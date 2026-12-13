class TaskController {
  constructor(taskService) {
    this.taskService = taskService;
    this.getAll = this.getAll.bind(this);
    this.getById = this.getById.bind(this);
    this.create = this.create.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);
  }

  getAll(req, res) {
    try {
      const tasks = this.taskService.getAllTasks(req.query);
      return res.status(200).json({
        success: true,
        count: tasks.length,
        data: tasks
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        success: false,
        message: 'Gorevler listelenirken hata olustu',
        error: error.message
      });
    }
  }

  getById(req, res) {
    try {
      const task = this.taskService.getTaskById(req.params.id);
      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Belirtilen ID ile gorev bulunamadi'
        });
      }
      return res.status(200).json({
        success: true,
        data: task
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        success: false,
        message: 'Gorev detayi getirilirken hata olustu',
        error: error.message
      });
    }
  }

  create(req, res) {
    try {
      const { title } = req.body || {};
      if (!title || String(title).trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'title alani zorunludur'
        });
      }

      const createdTask = this.taskService.createTask(req.body);
      return res.status(201).json({
        success: true,
        message: 'Gorev basariyla olusturuldu',
        data: createdTask
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        success: false,
        message: 'Gorev olusturulurken hata olustu',
        error: error.message
      });
    }
  }

  update(req, res) {
    try {
      const updatedTask = this.taskService.updateTask(req.params.id, req.body || {});
      if (!updatedTask) {
        return res.status(404).json({
          success: false,
          message: 'Guncellenecek gorev bulunamadi'
        });
      }
      return res.status(200).json({
        success: true,
        message: 'Gorev basariyla guncellendi',
        data: updatedTask
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        success: false,
        message: 'Gorev guncellenirken hata olustu',
        error: error.message
      });
    }
  }

  remove(req, res) {
    try {
      const deleted = this.taskService.deleteTask(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Silinecek gorev bulunamadi'
        });
      }
      return res.status(200).json({
        success: true,
        message: 'Gorev basariyla silindi'
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        success: false,
        message: 'Gorev silinirken hata olustu',
        error: error.message
      });
    }
  }
}

module.exports = TaskController;