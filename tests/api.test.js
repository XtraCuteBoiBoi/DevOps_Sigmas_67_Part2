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

    describe('PUT /tasks/:id', () => {
        const updatedTask = {
            id: 't01',
            name: 'Updated API',
            categoryId: "2",
            subjectId: "3",
            priorityId: "3",
            statusId: "3",
            month: "Jan",
            year: "2027",
            hour: "22:00"
        };

        describe('Positive Cases', () => {
            // update task that has 1 task exist in task.json
            it('should update the task when only one task exists', async () => {
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(200);
                checkDataIsEqual(res.body.message, 'Task updated successfully!')
                checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask })
            })
            // update correct task when multiple tasks exist in task.json
            it('should update the correct task when multiple tasks exist', async () => {
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(200);
                checkDataIsEqual(res.body.message, 'Task updated successfully!')
                checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask })
            })
            const taskFields = [
                { field: 'name', value: 'Updated FWEB MVP Part 1' },
                { field: 'categoryId', value: '5' },
                { field: 'subjectId', value: '7' },
                { field: 'priorityId', value: '2' },
                { field: 'statusId', value: '3' },
                { field: 'month', value: 'Dec' },
                { field: 'year', value: '2027' },
                { field: 'hour', value: '23:00' }]
            // update task when a field's value has changed
            taskFields.forEach(({ field, value }) => {
                it(`should update the task when only ${field} has changed`, async () => {
                    let updatedTask = { ...originalTasks[0], [field]: value }
                    if (field === 'subjectId') {
                        updatedTask = { ...originalTasks[0], categoryId: '2', subjectId: value }
                    }
                    const res = await request(app).put(apiUrl).send(updatedTask)

                    expect(res.status).toBe(200);
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Task updated successfully!' })
                })
            })
        });

        describe('Negative Cases', () => {
            // invalid task id format
            it('should return 400 when task has an invalid ID format', async () => {
                const res = await request(app).put('/tasks/abc').send(updatedTask);

                expect(res.status).toBe(400);
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Invalid task id. Please ensure you are updating a task in a correct id format.' })
            });
            // task does not exist in task.json
            it('should return 404 when task does not exist', async () => {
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
                const res = await request(app).put(`/tasks/t200`).send(updatedTask);

                expect(res.status).toBe(404);
                checkDataIsEqual(res.body.message, 'Task not found.')
            })
            const taskFields = [
                { field: 'name', value: null },
                { field: 'categoryId', value: null },
                { field: 'priorityId', value: null },
                { field: 'statusId', value: null },
                { field: 'month', value: null },
                { field: 'year', value: null },
                { field: 'hour', value: null }];
            // submitting a form with null values
            taskFields.forEach(({ field, value }) => {
                it(`should return 400 when ${field} is null`, async () => {
                    const updatedTask = { ...originalTasks[0], [field]: value }

                    const res = await request(app).put(apiUrl).send(updatedTask);

                    expect(res.status).toBe(400);
                    checkDataIsEqual(res.body.message, 'Invalid value. The value cannot be null.')
                });
            });
            // empty field values are submitted
            it('should return 400 when required fields contain empty strings', async () => {
                const updatedTask = {
                    ...originalTasks[0],
                    name: '',
                    categoryId: '',
                    subjectId: '',
                    priorityId: '',
                    statusId: '',
                    month: '',
                    year: '',
                    hour: ''
                };
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(400)
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Value(s) cannot be an empty string! Please enter a value.' })
            });
            // task name length exceeds 100 characters
            it('should return 404 when task name exceeds 100 characters', async () => {
                const updatedTask = { ...originalTasks[0], name: 'a'.repeat(200) };
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(404)
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Task name must be 100 characters or fewer.' })
            });

            const checkInvalidDropdownValues = ({
                field,
                description,
                range,
                errorMsg,
                min,
                max,
                additionalCases = []
            }) => {
                const invalidCases = [...additionalCases];

                if (min !== undefined) {
                    invalidCases.push({
                        value: String(min - 1),
                        description: `is below the allowed range (${range})`
                    });
                }

                if (max !== undefined) {
                    invalidCases.push({
                        value: String(max + 1),
                        description: `exceeds the allowed range (${range})`
                    });
                }

                invalidCases.forEach(({ value, description: reason }) => {
                    it(`should return 400 when the ${description} ${reason}`, async () => {
                        const updatedTask = { ...originalTasks[0], [field]: value };
                        const res = await request(app).put(apiUrl).send(updatedTask);

                        expect(res.status).toBe(400);
                        checkDataIsEqual({ data: res.body.message, dataChecked: errorMsg });
                    });
                });
            };


            describe('Category ID Validations', () => {
                checkInvalidDropdownValues({
                    field: 'categoryId',
                    description: 'category ID',
                    range: '1-5',
                    min: 1,
                    max: 5,
                    errorMsg: 'Invalid category option! Please choose the category from the dropdown menu.'
                });
                // const invalidDropdownCases = [
                //     // subject ID value is outside the allowed range < 1
                //     { value: '-2', description: 'is below the allowed range (1-5)' },
                //     // subject ID value is outside the allowed range > 8
                //     { value: '20', description: 'exceeds the allowed range (1-5)' },
                //     // invalid subject ID (letters not numbers)
                //     { value: 'JorellTrump', description: 'contains non-numeric characters' },
                // ];
                // invalidDropdownCases.forEach(({ value, description }) => {
                //     it(`should return 400 when the subject ID ${description}`, async () => {
                //         const updatedTask = { ...originalTasks[0], categoryId: '2', subjectId: value };
                //         const res = await request(app).put(apiUrl).send(updatedTask);

                //         expect(res.status).toBe(400)
                //         checkDataIsEqual({ data: res.body.message, dataChecked: 'Invalid category option! Please choose the category from the dropdown menu.' })
                //     })
                // })
            })

            describe('Subject ID Validations', () => {
                // 'Academic' category requires a subject
                it('should return 400 when an academic task has no subject selected', async () => {
                    const updatedTask = { ...originalTasks[0], categoryId: '2', subjectId: null }
                    const res = await request(app).put(apiUrl).send(updatedTask);

                    expect(res.status).toBe(400)
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Academic category requires a subject.' })
                });
                const invalidDropdownCases = [
                    // subject ID value is outside the allowed range < 1
                    { value: '-2', description: 'is below the allowed range (1-8)' },
                    // subject ID value is outside the allowed range > 8
                    { value: '20', description: 'exceeds the allowed range (1-8)' },
                    // invalid subject ID (letters not numbers)
                    { value: 'JorellTrump', description: 'contains non-numeric characters' },
                ];
                invalidDropdownCases.forEach(({ value, description }) => {
                    it(`should return 400 when the subject ID ${description}`, async () => {
                        const updatedTask = { ...originalTasks[0], categoryId: '2', subjectId: value };
                        const res = await request(app).put(apiUrl).send(updatedTask);

                        expect(res.status).toBe(400)
                        checkDataIsEqual({ data: res.body.message, dataChecked: 'Invalid subject option! Please choose the subject from the dropdown menu.' })
                    })
                })
            });

            const invalidDropdownCases = [
                {
                    field: 'categoryId',
                    value: '20',
                    description: 'category ID',
                    range: '1-5',
                    errorMsg: 'Invalid category option! Please choose the category from the dropdown menu.'
                },
                {
                    field: 'priorityId',
                    value: '20',
                    description: 'priority ID',
                    range: '1-3',
                    errorMsg: 'Invalid priority option! Please choose the priority from the dropdown menu.'
                },
                {
                    field: 'statusId',
                    value: '20',
                    description: 'status ID',
                    range: '1-3',
                    errorMsg: 'Invalid status option! Please choose the status from the dropdown menu.'
                },
                {
                    field: 'month',
                    value: 'Trump',
                    description: 'month',
                    range: 'Jan-Dec',
                    errorMsg: 'Invalid month value! Please select a valid month value.'
                },
                {
                    field: 'year',
                    value: '99999',
                    description: 'year',
                    range: 'exactly four digits',
                    errorMsg: 'Invalid year value! Please enter exactly 4 digit year.'
                }
            ];
            invalidDropdownCases.forEach(({ field, value, description, range, errorMsg }) => {
                it(`should return 400 when the ${description} is outside the allowed range (${range})`, async () => {
                    const updatedTask = { ...originalTasks[0], [field]: value }
                    const res = await request(app).put(apiUrl).send(updatedTask);
                    console.log([field], updatedTask)
                    expect(res.status).toBe(400)
                    checkDataIsEqual({ data: res.body.message, dataChecked: errorMsg })
                })
            })

        })

    })





})