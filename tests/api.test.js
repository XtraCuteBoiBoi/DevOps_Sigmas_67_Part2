const request = require('supertest');
const { app, server } = require('../index');
const fs = require('fs').promises;
const path = require('path');
const TASK_FILE = path.join('utils', 'task.json');

// Close server after all tests complete
// afterAll(() => server.close());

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
    server.close()
});

const checkDataIsEqual = ({ data, dataChecked }) => {
    expect(data).toEqual(dataChecked)
}

describe('API Tests for Edit Task', () => {
    describe('GET /', () => {
        test('GET / should return 200', async () => {
            const response = await request(app).get('/');
            expect(response.statusCode).toBe(200);
        });
    });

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

        describe('Positive Cases (2):', () => {
            // if there is only 1 task existed in task.json
            it('should retrieve a task when only one task exists', async () => {
                let oneTask = [originalTasks[0]]
                await getTaskByIdAPI({ dataChecked: oneTask[0], fileAction: 'overwrite', fileActionResult: JSON.stringify(oneTask), url: `/tasks/${oneTask[0].id}`, })
            });
            // successfully retrieve task by ID
            it('should retrieve task by ID', async () => {
                await getTaskByIdAPI({ dataChecked: originalTasks[0] })
            });
        })

        describe('Negative Cases (1):', () => {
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

        describe('Edge Cases (1):', () => {
            // retrieve last/max task ID in task.json
            it('should retrieve the last task in the task list', async () => {
                const lastTask = originalTasks[originalTasks.length - 1];
                await getTaskByIdAPI({
                    url: `/tasks/${lastTask.id}`,
                    dataChecked: lastTask
                })
            });
        });

        describe('Error Handling and Exceptions Validations (5):', () => {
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
            it('should return 400 when task.json contains an invalid JSON structure', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: '{}',
                    checkStatusCode: 400,
                    hasResBody: false,
                    dataChecked: 'Invalid JSON structure'
                })
            });
            // content is empty but task.json exists
            it('should return 400 when task.json is empty', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: '',
                    checkStatusCode: 400,
                    hasResBody: false,
                    dataChecked: 'Empty JSON file'
                })
            });
            // data contain missing fields
            it('should return 400 when task data contains missing fields', async () => {
                await getTaskByIdAPI({
                    fileAction: 'overwrite',
                    fileActionResult: JSON.stringify([{ id: 't01', name: 'Test Task' }]),
                    checkStatusCode: 400,
                    hasResBody: false,
                    dataChecked: 'Missing data field(s) of a task!'
                })
            });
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

        describe('Positive Cases (11):', () => {
            // update task that has 1 task exist in task.json
            it('should update the task when only one task exists', async () => {
                await fs.writeFile(TASK_FILE, JSON.stringify([originalTasks[0]]), 'utf8');
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(200);
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Task updated successfully!' })
                checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask })
            })
            // update correct task when multiple tasks exist in task.json
            it('should update the correct task when multiple tasks exist', async () => {
                const updatedMultiTasks = { ...originalTasks[0], ...updatedTask };
                const remainingTasks = originalTasks.filter((task) => task.id !== updatedMultiTasks.id);

                const res = await request(app).put(apiUrl).send(updatedMultiTasks);

                expect(res.status).toBe(200);
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Task updated successfully!' })
                checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask });

                const updatedTaskList = JSON.parse(await fs.readFile(TASK_FILE, 'utf8'));
                const currentRemainingTasks = updatedTaskList.filter((task) => task.id !== updatedMultiTasks.id)

                checkDataIsEqual({ data: currentRemainingTasks, dataChecked: remainingTasks })

            });
            // update task when an academic category is selected with assigned subject
            it('should successfully update a task from non-Academic to Academic category with a subject', async () => {
                const updatedCategoryTask = { ...originalTasks[0], categoryId: '2', subjectId: '3' };
                const res = await request(app).put(apiUrl).send(updatedCategoryTask);

                expect(res.status).toBe(200);
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Task updated successfully!' })
                checkDataIsEqual({ data: res.body.task, dataChecked: updatedCategoryTask })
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
                    checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask })
                })
            })
        });

        describe('Negative Cases (26):', () => {
            describe('Invalid ID format and Non-Existent ID', () => {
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
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Task not found.' })
                })
            })

            describe('Missing and Empty fields', () => {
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
                        checkDataIsEqual({ data: res.body.message, dataChecked: 'Invalid value. The value cannot be null.' })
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
            })



            describe('Task Name', () => {
                // task name not a string
                it('should return 500 when task name is not a string', async () => {
                    const updatedTask = { ...originalTasks[0], name: 123 };
                    const res = await request(app).put(apiUrl).send(updatedTask);
                    expect(res.status).toBe(500);
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Task name must be a string.' })
                });
                // task name length exceeds 100 characters
                it('should return 400 when task name exceeds 100 characters', async () => {
                    const updatedTask = { ...originalTasks[0], name: 'a'.repeat(200) };
                    const res = await request(app).put(apiUrl).send(updatedTask);

                    expect(res.status).toBe(400)
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Task name must be 100 characters or fewer.' })
                });
            })

            const checkInvalidDropdownValues = ({
                field,
                description,
                range,
                errorMsg,
                min = 0,
                max = 0,
                additionalCases = []
            }) => {
                const invalidCases = [...additionalCases];

                if (min !== 0) {
                    invalidCases.push({
                        value: String(min - 20),
                        description: `is below the allowed range (${range})`
                    });
                }

                if (max !== 0) {
                    invalidCases.push({
                        value: String(max + 20),
                        description: `exceeds the allowed range (${range})`
                    });
                }
                invalidCases.forEach(({ value, description: reason }) => {
                    it(`should return 400 when ${description} ${reason}`, async () => {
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
            })

            describe('Subject ID Validations', () => {
                // 'Academic' category requires a subject
                it('should return 400 when an academic task has no subject selected', async () => {
                    const updatedTask = { ...originalTasks[0], categoryId: '2', subjectId: null }
                    const res = await request(app).put(apiUrl).send(updatedTask);

                    expect(res.status).toBe(400)
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Academic category requires a subject.' })
                });
                checkInvalidDropdownValues({
                    field: 'subjectId',
                    description: 'subject ID',
                    range: '1-8',
                    min: 1,
                    max: 8,
                    errorMsg: 'Invalid subject option! Please choose the subject from the dropdown menu.',
                    // invalid subject ID (letters not numbers)
                    additionalCases: [{ value: 'JorellTrump', description: 'contains non-numeric characters' }]
                });
            });

            describe('Priority ID Validations', () => {
                checkInvalidDropdownValues({
                    field: 'priorityId',
                    description: 'priority ID',
                    range: '1-3',
                    min: 1,
                    max: 3,
                    errorMsg: 'Invalid priority option! Please choose the priority from the dropdown menu.'
                });
            })
            describe('Status ID Validations', () => {
                checkInvalidDropdownValues({
                    field: 'statusId',
                    description: 'status ID',
                    range: '1-3',
                    min: 1,
                    max: 3,
                    errorMsg: 'Invalid status option! Please choose the status from the dropdown menu.'
                });
            })
            describe('Month Validations', () => {
                checkInvalidDropdownValues({
                    field: 'month',
                    description: 'month',
                    errorMsg: 'Invalid month value! Please select a valid month value.',
                    additionalCases: [{ value: 'TrumpMonth', description: 'contains an invalid month value' }]
                });
            })
            describe('Year Validations', () => {
                checkInvalidDropdownValues({
                    field: 'year',
                    description: 'year',
                    errorMsg: 'Invalid year value! Please enter exactly 4 digit year.',
                    additionalCases: [
                        { value: '99', description: 'is below four digits' },
                        { value: '99999', description: 'exceeds four digits' },
                        { value: 'TrumpYear', description: 'contains non-numeric characters' }
                    ]
                });
            })
        });

        describe('Edge Cases (19):', () => {
            // update task when the task array is empty
            it('should return 404 when task array is empty', async () => {
                await fs.writeFile(TASK_FILE, JSON.stringify([]), 'utf8');

                const updatedTask = { ...originalTasks[0] };
                const res = await request(app).put(apiUrl).send(updatedTask);

                expect(res.status).toBe(404)
                checkDataIsEqual({ data: res.body.message, dataChecked: 'Task not found.' })
            })

            const taskPositions = [{ name: 'first', index: 0 }, { name: 'last', index: -1 }];
            // update the first and last task in the task list
            taskPositions.forEach(({ name, index }) => {
                it(`should successfully update the ${name} task in the task list`, async () => {
                    const task = originalTasks[index === -1 ? originalTasks.length - 1 : index];
                    const updatedTask = { ...task, name: 'Updated task' };
                    const res = await request(app).put(`/tasks/${task.id}`).send(updatedTask);

                    expect(res.status).toBe(200);
                    checkDataIsEqual({ data: res.body.message, dataChecked: 'Task updated successfully!' });
                    checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask });
                });
            });
            const taskFields = [
                // update task when task name contains contain special characters
                { fieldName: 'task name', field: 'name', value: '!@#$%^&*()', description: "contains special characters" },
                // update task when task name contains contain spaces between each word
                { fieldName: 'task name', field: 'name', value: 'Donald Trump Space X', description: "contains spaces between each word" },
                // update task when task name contains exactly 1 character1 (test at the min limit)
                { fieldName: 'task name', field: 'name', value: 'a', description: "contains exactly 1 character" },
                // update task when task name contains exactly 100 characters (test at the max limit)
                { fieldName: 'task name', field: 'name', value: 'a'.repeat(100), description: "contains exactly 100 characters" },
                // update task when category ID is at 1 (min value)
                { fieldName: 'category ID', field: 'categoryId', value: '1', description: "is at minimum ID (1-5)" },
                // update task when category ID is at 5 (max value)
                { fieldName: 'category ID', field: 'categoryId', value: '5', description: "is at maximum ID (1-5)" },
                // update task when subject ID is at 1 (min value)
                { fieldName: 'subject ID', field: 'subjectId', value: '1', description: "is at minimum ID (1-8)" },
                // update task when subject ID is at 8 (max value)
                { fieldName: 'subject ID', field: 'subjectId', value: '8', description: "is at maximum ID (1-8)" },
                // update task when priority ID is at 1 (min value)
                { fieldName: 'priority ID', field: 'priorityId', value: '1', description: "is at minimum ID (1-3)" },
                // update task when priority ID is at 3 (max value)
                { fieldName: 'priority ID', field: 'priorityId', value: '3', description: "is at maximum ID (1-3)" },
                // update task when status ID is at 1 (min value)
                { fieldName: 'status ID', field: 'statusId', value: '1', description: "is at minimum ID (1-3)" },
                // update task when status ID is at 3 (max value)
                { fieldName: 'status ID', field: 'statusId', value: '3', description: "is at maximum ID (1-3)" },
                // update task when month is on Jan (min value)
                { fieldName: 'month', field: 'month', value: 'Jan', description: "is at first month (Jan-Dec)" },
                // update task when month is on Dec (max value)
                { fieldName: 'month', field: 'month', value: 'Dec', description: "is at last month (Jan-Dec)" },
                // update task when year is at 0000 (min value)
                { fieldName: 'year', field: 'year', value: '0000', description: "is at minimum four-digit year" },
                // update task when year is at 9999 (max value)
                { fieldName: 'year', field: 'year', value: '9999', description: "is at maximum four-digit year" },
            ];
            // fields boundary validations
            taskFields.forEach(({ fieldName, field, value, description, statusCode = 200 }) => {
                describe(`${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)}`, () => {
                    it(`should successfully update task when ${fieldName} ${description}`, async () => {
                        const updatedTask = { ...originalTasks[0], [field]: value };
                        if (fieldName === 'subject ID') {
                            updatedTask.categoryId = "2"
                        }
                        const res = await request(app).put(apiUrl).send(updatedTask);

                        expect(res.status).toBe(statusCode)
                        checkDataIsEqual({ data: res.body.message, dataChecked: 'Task updated successfully!' })
                        checkDataIsEqual({ data: res.body.task, dataChecked: updatedTask })
                    });
                })
            });
        });

        describe('Error Handling and Exceptions Validations (5):', () => {
            const checkFileErrorAPI = async ({
                fileContent,
                statusCode = 400,
                errorMsg
            }) => {
                await fs.writeFile(TASK_FILE, fileContent, 'utf8');

                const res = await request(app).put(apiUrl).send(originalTasks[0]);

                expect(res.status).toBe(statusCode);
                checkDataIsEqual({ data: res.body.message, dataChecked: errorMsg });
            };
            // invalid JSON syntax (missing curly braces)
            it('should return 400 when JSON syntax is invalid', async () => {
                await checkFileErrorAPI({
                    fileContent: '{invalid JSON',
                    errorMsg: 'Invalid JSON syntax'
                });
            });
            // invalid json structure (missing [] at the front)
            it('should return 400 when JSON structure is invalid', async () => {
                await checkFileErrorAPI({
                    fileContent: '{}',
                    errorMsg: 'Invalid JSON structure'
                });
            });
            // no data in json file (e.g. file existed but no content inside the file)
            it('should return 400 when JSON file is empty', async () => {
                await checkFileErrorAPI({
                    fileContent: '',
                    errorMsg: 'Empty JSON file'
                });
            });
            // missing fields (undefined)
            it('should return 400 when task fields are missing', async () => {
                await checkFileErrorAPI({
                    fileContent: JSON.stringify([{ id: 't01', name: 'Test Task' }]),
                    errorMsg: 'Missing data field(s) of a task!'
                });
            });
            // task.json does not exist
            it('should return 404 when the task file does not exist', async () => {
                await fs.rename(TASK_FILE, `${TASK_FILE}.backup`);

                const res = await request(app).put(apiUrl).send(originalTasks[0]);

                expect(res.status).toBe(404);
                checkDataIsEqual({ data: res.body.message, dataChecked: 'No task found to edit.' });

                await fs.rename(`${TASK_FILE}.backup`, TASK_FILE);
            });
        });
    });
});
