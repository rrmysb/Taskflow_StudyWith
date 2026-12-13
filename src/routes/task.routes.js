const express = require('express');

function createTaskRouter(taskController) {
  const router = express.Router();

  router.get('/', taskController.getAll);
  router.get('/:id', taskController.getById);
  router.post('/', taskController.create);
  router.put('/:id', taskController.update);
  router.delete('/:id', taskController.remove);

  return router;
}

module.exports = createTaskRouter;