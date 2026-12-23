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



    // reset task.json before every test
    beforeEach(async () => {
        await fs.writeFile(TASK_FILE, originalData, 'utf8');
    });

    describe('GET /tasks/:id', () => {
        const getTaskByIdAPI = async ({
            fileAction = '',
            fileActionResult = '',
            url = apiUrl,
            checkStatusCode = 200,
            dataChecked,
            hasResBody = true
        }) => {
            if (fileAction === 'rename') {
                await fs.rename(TASK_FILE, fileActionResult);
            } else if (fileAction === 'overwrite') {
                await fs.writeFile(TASK_FILE, fileActionResult);
            }
            const res = await request(app).get(url)
            expect(res.status).toBe(checkStatusCode)
            expect(hasResBody ? res.body : res.body.message).toEqual(dataChecked)
        };

        describe('Positive Cases', () => {
            // successfully retrieve task by ID
            it('should retrieve task by ID', async () => {
                await getTaskByIdAPI({ dataChecked: originalTasks[0] })
            });
        })

        describe('Negative Cases', () => {
            // task not found
            it('should return 404 when task is not found', async () => {
                await getTaskByIdAPI({
                    url: `/tasks/t200`,
                    checkStatusCode: 404,
                    dataChecked: 'Task not found.',
                    hasResBody: false
                })
            });
        })

        describe('Edge Cases', () => {
            // if there is only 1 task existed in task.json
            it('should retrieve a task when only one task exists', async () => {
                await getTaskByIdAPI({ dataChecked: originalTasks[0] })
            });
            // retrieve last/max task ID in task.json
            it('should retrieve the last task in the task list', async () => {
                const lastTask = originalTasks[originalTasks.length - 1];
                await getTaskByIdAPI({
                    url: `/tasks/${lastTask.id}`,
                    dataChecked: lastTask
                })
            });
        });

        describe('Error Handling and Exceptions Validations', () => {
            // return empty array if task.json file does not exist
            it('should return an empty array when task.json does not exist', async () => {
                await getTaskByIdAPI({
                    fileAction: 'rename',
                    fileActionResult: `${TASK_FILE}.backup`,
                    dataChecked: []
                })
                // restore task.json.backup to task.json
                await fs.rename(`${TASK_FILE}.backup`, TASK_FILE);
            });
            // invalid JSON syntax (missing curly braces)
            it('should return 400 when task.json contains invalid JSON syntax', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: '{invalid JSON',
                    checkStatusCode: 400,
                    hasResBody: false,
                    dataChecked: 'Invalid JSON syntax'
                })
            });
            // incomplete structure (missing [] in front)
            it('should return 500 when task.json contains an invalid JSON structure', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: '{}',
                    checkStatusCode: 500,
                    hasResBody: false,
                    dataChecked: 'Invalid JSON structure'
                })
            });
            // content is empty but task.json exists
            it('should return 500 when task.json is empty', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: '',
                    checkStatusCode: 500,
                    hasResBody: false,
                    dataChecked: 'Empty JSON file'
                })
            });
            // data contain missing fields
            it('should return 500 when task data contains missing fields', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: JSON.stringify([{ id: 't01', name: 'Test Task' }]),
                    checkStatusCode: 500,
                    hasResBody: false,
                    dataChecked: 'Missing data field(s) of a task!'
                })
            });
        })
    });

    // finished GET API, tmr continue PUT API

    describe('PUT /tasks/:id', () => {

        describe('Positive Cases', () => {
            const updatedTask = {
                id: 't01',
                name: 'Updated API',
                categoryId: "2",
                subjectId: "3",
                priorityId: "3",
                statusId: "3",
                month: "Dec",
                year: "2026",
                hour: "22:00"
            };
            // update task that has 1 task exist in task.json
            it('should update the task when only one task exists', async () => {
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(200);
                checkDataIsEqual(res.body.message, 'Task updated successfully!')

                checkDataIsEqual({
                    data: res.body.task,
                    dataChecked: updatedTask
                })
            })
            // update correct task when multiple tasks exist in task.json
            it('should update the task when only one task exists', async () => {
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(200);
                checkDataIsEqual(res.body.message, 'Task updated successfully!')

                checkDataIsEqual({
                    data: res.body.task,
                    dataChecked: updatedTask
                })
            })
        });



        // describe('Negative Cases', () => {
        //     it('should return 400 when task ID format is invalid', async () => {
        //         const res = await request(app).put('/tasks/abc').send(mockData);

        //         expect(res.status).toBe(400);
        //         expect(res.body.message).toContain('Invalid task id');
        //     });
        //     // it('should return when task', async () => {
        //     //     // Define the updated data for the resource
        //     //     const updatedTask = {
        //     //         name: 'Updated API',
        //     //         categoryId: "2",
        //     //         subjectId: "3",
        //     //         priorityId: "3",
        //     //         statusId: "3",
        //     //         month: "Dec",
        //     //         year: "2026",
        //     //         hour: "22:00"
        //     //     };

        //     //     // Send a PUT request to update the resource by ID
        //     //     const res = await request(app).put(`/tasks/${taskId}`).send(updatedTask);

        //     //     // Check that the task returned a 200 (OK) status
        //     //     expect(res.status).toBe(200);

        //     //     // Verify that the task's name was updated successfully
        //     //     checkDataIsEqual(res.body.task.name, 'Updated API')
        //     // })
        // })

    })





})