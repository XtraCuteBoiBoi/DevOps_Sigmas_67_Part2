const request = require('supertest');
const { app, server } = require('../index');
const fs = require('fs').promises;
const path = require('path');
const TASK_FILE = path.join('utils', 'task.json');

// Close server after all tests complete
afterAll(() => server.close());

// back up current state of task.json (preserve original data first)
let originalData; // store current data from task.json
let originalTasks; // store list of data from task.json
beforeAll(async () => {
    originalData = await fs.readFile(TASK_FILE, 'utf8');
    originalTasks = JSON.parse(originalData);
});

// restore original data after all tests so that any update to the data will not be carried over
afterAll(async () => {
    await fs.writeFile(TASK_FILE, originalData, 'utf8');
});

const checkDataIsEqual = ({ data, dataChecked }) => {
    expect(data).toEqual(dataChecked)
}

describe('API Tests for Edit Task', () => {
    const taskId = 't01';
    const apiUrl = `/tasks/${taskId}`

    const mockData = {
        id: "t01",
        name: "Updated API",
        categoryId: "2",
        subjectId: "3",
        priorityId: "3",
        statusId: "3",
        month: "Dec",
        year: "2026",
        hour: "22:00"
    }

    // reset task.json before every test
    beforeEach(async () => {
        await fs.writeFile(TASK_FILE, originalData, 'utf8');
    });

    describe('/GET /tasks/:id Task By ID', () => {
        // successfully retrieve task by ID
        describe('Positive Cases', () => {
            it('should retrieve task by ID', async () => {
                const res = await request(app).get(apiUrl);

                expect(res.status).toBe(200);
                checkDataIsEqual({
                    data: res.body,
                    dataChecked: originalTasks[0]
                })
            });
        })
        // task does not exist
        describe('Negative Cases', () => {
            it('should return 404 when task is not found', async () => {
                const wrongTaskId = 't200'
                const res = await request(app).get(`/tasks/:${wrongTaskId}`);

                expect(res.status).toBe(404);
                checkDataIsEqual({
                    data: res.body.message,
                    dataChecked: 'Task not found.'
                })
            });
        })

        describe('Edge Cases', () => {
            // if there is only 1 task existed in task.json
            it('should retrieve a task when only one task exists', async () => {
                const res = await request(app).get(apiUrl);

                expect(res.status).toBe(200);
                checkDataIsEqual({
                    data: res.body,
                    dataChecked: originalTasks[0]
                });
            });
            // retrieve last/max task ID in task.json
            it('should retrieve the last task in the task list', async () => {
                const lastTask = originalTasks[originalTasks.length - 1];

                const res = await request(app).get(`/tasks/${lastTask.id}`);

                expect(res.status).toBe(200);
                checkDataIsEqual({
                    data: res.body,
                    dataChecked: lastTask
                });
            });
        });

        describe('Error Handling and Exceptions Validations', () => {
            it('should return an empty array when task.json does not exist', async () => {
                await fs.rename(TASK_FILE, `${TASK_FILE}.backup`);

                try {
                    const res = await request(app).get('/tasks/t01');

                    expect(res.status).toBe(200);
                    expect(res.body).toEqual([]);
                } finally {
                    await fs.rename(`${TASK_FILE}.backup`, TASK_FILE);
                }
            });
            it('should return 400 when task.json contains invalid JSON syntax', async () => {
                await fs.writeFile(TASK_FILE, '{invalid JSON');

                const res = await request(app).get('/tasks/t01');

                expect(res.status).toBe(400);
                expect(res.body.message).toBe('Invalid JSON syntax');
            });
            it('should return 500 when task.json contains an invalid JSON structure', async () => {
                await fs.writeFile(TASK_FILE, JSON.stringify({
                    id: 't01',
                    name: 'Test Task'
                }));

                const res = await request(app).get('/tasks/t01');

                expect(res.status).toBe(500);
                expect(res.body.message).toBe('Invalid JSON structure');
            });
            it('should return 500 when task.json is empty', async () => {
                await fs.writeFile(TASK_FILE, '');

                const res = await request(app).get('/tasks/t01');

                expect(res.status).toBe(500);
                expect(res.body.message).toBe('Empty JSON file');
            });
            it('should return 500 when task data contains missing fields', async () => {
                await fs.writeFile(
                    TASK_FILE,
                    JSON.stringify([{ id: 't01', name: 'Test Task' }])
                );

                const res = await request(app).get('/tasks/t01');

                expect(res.status).toBe(500);
                expect(res.body.message).toBe('Missing data field(s) of a task!');
            });
        })


    });

    describe('/PUT /tasks/:id Update Task By ID', () => {
        // successfully update task by ID
        describe('Positive Cases', () => {
            it('should update task by ID', async () => {
                const updatedTask = {
                    name: 'Updated API',
                    categoryId: "2",
                    subjectId: "3",
                    priorityId: "3",
                    statusId: "3",
                    month: "Dec",
                    year: "2026",
                    hour: "22:00"
                };

                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(200);
                checkDataIsEqual(res.body.message, 'Task updated successfully!')
                checkDataIsEqual({
                    data: res.body.task,
                    dataChecked: { ...originalTasks[0], ...updatedTask }
                })
            })
        });
        describe('Negative Cases', () => {
            it('should return 400 when task ID format is invalid', async () => {
                const res = await request(app).put('/tasks/abc').send(mockData);

                expect(res.status).toBe(400);
                expect(res.body.message).toContain('Invalid task id');
            });
            // it('should return when task', async () => {
            //     // Define the updated data for the resource
            //     const updatedTask = {
            //         name: 'Updated API',
            //         categoryId: "2",
            //         subjectId: "3",
            //         priorityId: "3",
            //         statusId: "3",
            //         month: "Dec",
            //         year: "2026",
            //         hour: "22:00"
            //     };

            //     // Send a PUT request to update the resource by ID
            //     const res = await request(app).put(`/tasks/${taskId}`).send(updatedTask);

            //     // Check that the task returned a 200 (OK) status
            //     expect(res.status).toBe(200);

            //     // Verify that the task's name was updated successfully
            //     checkDataIsEqual(res.body.task.name, 'Updated API')
            // })
        })

    })





})