var express = require('express');
var bodyParser = require("body-parser");
var app = express();
const path = require('path');
const PORT = process.env.PORT || 5050
var startPage = "index.html";

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());


const { searchTask } = require('./utils/AyersUtil');
const { createTask, deleteTask } = require('./utils/JorellUtil');
const { viewTasks, getTaskById, editTask } = require('./utils/WeiYeUtil');
const { sortTasks, filterTasks } = require('./utils/JanaUtil');


app.get('/', (req, res) => {
    res.sendFile(__dirname + "/public/" + startPage);
})

app.use(express.static(path.join(__dirname, 'public')));

// GET API (search tasks) - Ayers
app.get('/tasks/search', searchTask);
// GET API (display all tasks) - Wei Ye
app.get('/view-tasks', viewTasks);
// GET API with sorting functionality - Jana
app.get('/tasks', sortTasks);
// GET API but with filtering functionality: Jana
app.get('/filter-tasks', filterTasks);
// POST API - Create task: Jorell
app.post('/create-task', createTask);
// GET API (display 1 task) - Wei Ye
app.get('/tasks/:id', getTaskById);
// PUT API (update 1 task) - Wei Ye
app.put('/tasks/:id', editTask);
// DELETE API (delete 1 task) - Jorell (67)
app.delete('/tasks/:id', deleteTask);

// Stryker disable next-all: BlockStatement
/* istanbul ignore next */

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Demo project at http://localhost:${PORT}`);
    });
}

module.exports = { app };
module.exports = { app };

// module.exports = { app, server }