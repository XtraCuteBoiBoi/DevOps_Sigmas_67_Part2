// Import required modules and utilities
const fs = require('fs').promises;
const { getTaskById, editTask } = require('../utils/WeiYeUtil');
// Mock the 'fs' module so we don't interact with the real file system.
// Instead, we simulate how readFile and writeFile should behave.
jest.mock('fs', () => ({
    promises: {
        readFile: jest.fn(),
        writeFile: jest.fn(),
    }
}));

describe('Unit Tests for Edit Task', () => {
    const mockData = [{
        id: "t01",
        name: "Test Task",
        categoryId: "1",
        subjectId: null,
        priorityId: "1",
        statusId: "2",
        month: "Nov",
        year: "2026",
        hour: "14:00"
    }];

    const setUpMockData = (data = mockData) => {
        fs.readFile.mockResolvedValue(JSON.stringify(data));
        fs.writeFile.mockResolvedValue();
    };

    const checkDataIsEqual = (response, value) => {
        expect(response).toEqual(value)
    };

    // Reset mocks before each test to avoid "leaking" state between tests
    beforeEach(() => {
        jest.resetAllMocks();
    });

    describe('Get Task By ID', () => {
        const multipleMockData = [
            {
                id: "t01",
                name: "Test Task",
                categoryId: "1",
                subjectId: null,
                priorityId: "1",
                statusId: "2",
                month: "Nov",
                year: "2026",
                hour: "14:00"
            },
            {
                id: "t02",
                name: "ITAD Project Part 1",
                categoryId: "2",
                subjectId: "1",
                priorityId: "2",
                statusId: "2",
                month: "Dec",
                year: "2026",
                hour: "11:00"
            }]
        const getTaskByIdRequest = async ({
            idValue = "t01",
            statusCode = 200,
            data = mockData,
            rawData = null,
            noDataExist = false,
            hasResMsg = false,
            dataChecked,
            isRejectedValue = false
        }) => {
            if (rawData !== null) {
                if (isRejectedValue) {
                    fs.readFile.mockRejectedValue(rawData);
                } else {
                    fs.readFile.mockResolvedValue(rawData);
                }
            } else if (!noDataExist) {
                setUpMockData(data);
            }

            const req = { params: { id: idValue } };
            const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

            await getTaskById(req, res)

            const response = res.json.mock.calls[0][0]
            expect(res.status).toHaveBeenCalledWith(statusCode);
            expect(hasResMsg ? response.message : response).toEqual(dataChecked)
        }
        describe('Positive Cases (2):', () => {
            // only 1 task exists in task.json
            it('should retrieve a task when only one task exists', async () => {
                await getTaskByIdRequest({ idValue: 't01', dataChecked: mockData[0] })
            });
            // successfully retrieve task by ID
            it('should retrieve task by ID', async () => {
                await getTaskByIdRequest({ dataChecked: multipleMockData.find(task => String(task.id) === "t01"), data: multipleMockData })
            });
        });
        describe('Negative Cases (1):', () => {
            // task not found
            it('should return 404 when task is not found', async () => {
                await getTaskByIdRequest({
                    idValue: "t03",
                    statusCode: 404,
                    hasResMsg: true,
                    dataChecked: 'Task not found.'
                })
            })
        });

        describe('Edge Cases (1):', () => {
            // retrieve last/max task ID in task.json
            it('should retrieve the last task in the task list', async () => {
                const lastTask = multipleMockData[multipleMockData.length - 1];
                await getTaskByIdRequest({
                    idValue: lastTask.id,
                    data: multipleMockData,
                    dataChecked: lastTask
                })
            });
        })

        describe('Error Handling and Exceptions Validations (5):', () => {
            // invalid JSON syntax (missing curly braces)
            it('should return 400 when task.json contains invalid JSON syntax', async () => {
                await getTaskByIdRequest({
                    rawData: '{invalid JSON',
                    statusCode: 400,
                    hasResMsg: true,
                    dataChecked: 'Invalid JSON syntax'
                });
            });
            // incomplete structure (missing [] in front)
            it('should return 400 when task.json contains an invalid JSON structure', async () => {
                await getTaskByIdRequest({
                    rawData: '{}',
                    statusCode: 400,
                    noDataExist: true,
                    hasResMsg: true,
                    dataChecked: 'Invalid JSON structure'
                });
            });
            // content is empty but task.json exists
            it('should return 400 when task.json is empty', async () => {
                await getTaskByIdRequest({
                    statusCode: 400,
                    rawData: '',
                    hasResMsg: true,
                    dataChecked: 'Empty JSON file'
                })
            });
            // data contain missing fields
            it('should return 400 when task data contains missing fields', async () => {
                await getTaskByIdRequest({
                    statusCode: 400,
                    rawData: JSON.stringify([{ id: 't01', name: 'Test Task' }]),
                    hasResMsg: true,
                    dataChecked: 'Missing data field(s) of a task!'
                })
            });
            // return empty array if task.json file does not exist
            it('should return an empty array when task.json does not exist', async () => {
                const error = new Error('File not found');
                error.code = 'ENOENT';

                await getTaskByIdRequest({
                    rawData: error,
                    isRejectedValue: true,
                    dataChecked: []
                })
            });
        })
    });

    const checkUpdateTaskTestCase = async ({
        data = mockData,
        idValue = 't01',
        bodyValue = {},
        statusCode = 200,
        msgChecked = null,
        dataChecked = '',
        hasDataMsg = false,
        hasData = true,
        savedDataChecked = null,
    }) => {
        setUpMockData(data);

        const req = { params: { id: idValue }, body: { ...mockData[0], ...bodyValue } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await editTask(req, res);
        expect(res.status).toHaveBeenCalledWith(statusCode);

        const response = res.json.mock.calls[0][0]

        if (hasDataMsg) {
            checkDataIsEqual(response.message, msgChecked ?? 'Task updated successfully!')
        }
        if (hasData) {
            checkDataIsEqual(response.task, dataChecked)
        }
        if (savedDataChecked !== null) {
            const savedData = JSON.parse(fs.writeFile.mock.calls[0][1]);
            checkDataIsEqual(savedData, savedDataChecked);
        }
    }

    describe('Update Task By ID', () => {

        describe('Positive Cases (11):', () => {
            const updatedTask = {
                id: 't01',
                name: 'Edited Task Name',
                categoryId: "3",
                subjectId: null,
                priorityId: "2",
                statusId: "3",
                month: "Dec",
                year: "2026",
                hour: "15:00"
            }
            // update task that has 1 task exist in task.json
            it('should update the task when only one task exists', async () => {
                await checkUpdateTaskTestCase({
                    bodyValue: updatedTask,
                    hasDataMsg: true,
                    dataChecked: updatedTask
                });
            });
            // update task that when multiple tasks exist in task.json
            it('should update the correct task when multiple tasks exist', async () => {
                const multipleMockData = [
                    mockData[0],
                    {
                        id: "t02",
                        name: "Test2 Task",
                        categoryId: "2",
                        subjectId: "3",
                        priorityId: "1",
                        statusId: "2",
                        month: "Oct",
                        year: "2026",
                        hour: "11:00"
                    }
                ];
                const expectedSavedData = [updatedTask, multipleMockData[1]]

                await checkUpdateTaskTestCase({
                    bodyValue: updatedTask,
                    hasDataMsg: true,
                    dataChecked: updatedTask,
                    data: multipleMockData,
                    savedDataChecked: expectedSavedData
                });
            });
            // update task when an academic category is selected with assigned subject
            it('should successfully update a task from non-Academic to Academic category with a subject', async () => {
                const updatedCategoryTask = {
                    ...mockData[0],
                    categoryId: "2",
                    subjectId: "3"
                }
                await checkUpdateTaskTestCase({
                    bodyValue: {
                        categoryId: "2",
                        subjectId: "3"
                    },
                    hasDataMsg: true,
                    hasData: true,
                    dataChecked: updatedCategoryTask
                });
            });
            const taskFields = [
                { field: 'name', value: 'Updated FWEB MVP Part 1' },
                { field: 'categoryId', value: '5' },
                { field: 'subjectId', value: '7' },
                { field: 'priorityId', value: '2' },
                { field: 'statusId', value: '3' },
                { field: 'month', value: 'Dec' },
                { field: 'year', value: '2027' },
                { field: 'hour', value: '23:00' }];
            // update task when a field's value has changed
            taskFields.forEach(({ field, value }) => {
                it(`should update the task when only ${field} has changed`, async () => {
                    let updatedTask = { ...mockData[0], [field]: value };

                    if (field === 'subjectId') {
                        updatedTask = { ...mockData[0], categoryId: '2', subjectId: value };
                    }

                    let bodyValue = { [field]: value };

                    if (field === 'subjectId') {
                        bodyValue.categoryId = '2';
                    }

                    await checkUpdateTaskTestCase({
                        bodyValue,
                        hasDataMsg: true,
                        dataChecked: updatedTask
                    });
                });
            });
        });

        describe('Negative Cases (26):', () => {
            describe('Invalid ID format and Non-Existent ID', () => {
                // invalid task id format
                it('should return 400 when task has an invalid ID format', async () => {
                    await checkUpdateTaskTestCase({
                        idValue: 'jorellss',
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid task id. Please ensure you are updating a task in a correct id format.',
                        statusCode: 400
                    });
                });
                // task does not exist in task.json
                it('should return 404 when task does not exist', async () => {
                    await checkUpdateTaskTestCase({
                        idValue: 't200',
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Task not found.',
                        statusCode: 404,
                    });
                });
            })

            describe('Missing and Empty fields', () => {
                const requiredFields = [
                    'name',
                    'categoryId',
                    'priorityId',
                    'statusId',
                    'month',
                    'year',
                    'hour'
                ];
                // submitting a form with null values
                requiredFields.forEach((field) => {
                    it(`should return 400 when ${field} is null`, async () => {
                        await checkUpdateTaskTestCase({
                            bodyValue: {
                                // use value as property name
                                [field]: null
                            },
                            hasDataMsg: true,
                            hasData: false,
                            msgChecked: 'Invalid value. The value cannot be null.',
                            statusCode: 400
                        });
                    });
                })
                // empty field values are submitted
                it('should return 400 when required fields contain empty strings', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: {
                            name: "",
                            categoryId: "",
                            priorityId: "",
                            statusId: "",
                            month: "",
                            year: "",
                            hour: "",
                        },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Value(s) cannot be an empty string! Please enter a value.',
                        statusCode: 400
                    });
                });
            })

            describe('Task Name', () => {
                // task name is not a string
                it('should return 500 when task name is not a string', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: {
                            name: 123
                        },
                        statusCode: 500,
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Task name must be a string.'
                    });
                });
                // task name length exceeds 100 characters
                it('should return 400 when task name exceeds 100 characters', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: {
                            name: "a".repeat(200)
                        },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Task name must be 100 characters or fewer.',
                        statusCode: 400
                    });
                });
            })

            describe('Category ID Validations', () => {
                // category ID below allowed range
                it('should return 400 when category ID is below the allowed range (1-5)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { categoryId: '-19' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid category option! Please choose the category from the dropdown menu.',
                        statusCode: 400
                    });
                });
                // category ID exceed allowed range
                it('should return 400 when category ID exceeds the allowed range (1-5)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { categoryId: '25' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid category option! Please choose the category from the dropdown menu.',
                        statusCode: 400
                    });
                });
            });

            describe('Subject ID Validations', () => {
                // 'Academic' category requires a subject
                it('should return 400 when an academic task has no subject selected', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: {
                            categoryId: '2',
                            subjectId: ''
                        },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Academic category requires a subject.',
                        statusCode: 400
                    });
                });
                // contains non-numeric characters
                it('should return 400 when subject ID contains non-numeric characters', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { subjectId: 'abc' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid subject option! Please choose the subject from the dropdown menu.',
                        statusCode: 400
                    });
                });
                // below allowed range 
                it('should return 400 when subject ID is below the allowed range (1-8)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { subjectId: '-19' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid subject option! Please choose the subject from the dropdown menu.',
                        statusCode: 400
                    });
                });
                // exceeds allowed range
                it('should return 400 when subject ID exceeds the allowed range (1-8)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { subjectId: '28' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid subject option! Please choose the subject from the dropdown menu.',
                        statusCode: 400
                    });
                });
            });

            describe('Priority ID Validations', () => {
                // below allowed range 
                it('should return 400 when priority ID is below the allowed range (1-3)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { priorityId: '-19' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid priority option! Please choose the priority from the dropdown menu.',
                        statusCode: 400
                    });
                });
                // exceeds allowed range
                it('should return 400 when priority ID exceeds the allowed range (1-3)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { priorityId: '23' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid priority option! Please choose the priority from the dropdown menu.',
                        statusCode: 400
                    });
                });
            });

            describe('Status ID Validations', () => {
                // below allowed range 
                it('should return 400 when status ID is below the allowed range (1-3)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { statusId: '-19' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid status option! Please choose the status from the dropdown menu.',
                        statusCode: 400
                    });
                });
                // exceeds allowed range
                it('should return 400 when status ID exceeds the allowed range (1-3)', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { statusId: '23' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid status option! Please choose the status from the dropdown menu.',
                        statusCode: 400
                    });
                });
            });

            describe('Month Validations', () => {
                // contain invalid month
                it('should return 400 when month contains an invalid month value', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { month: 'Trump' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid month value! Please select a valid month value.',
                        statusCode: 400
                    });
                });
            });

            describe('Year Validations', () => {
                // less than 4 digits
                it('should return 400 when year is below four digits', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { year: '999' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid year value! Please enter exactly 4 digit year.',
                        statusCode: 400
                    });
                });
                // more than 4 digits
                it('should return 400 when year exceeds four digits', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { year: '99999' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid year value! Please enter exactly 4 digit year.',
                        statusCode: 400
                    });
                });
                // contains non-numeric characters
                it('should return 400 when year contains non-numeric characters', async () => {
                    await checkUpdateTaskTestCase({
                        bodyValue: { year: 'abcd' },
                        hasDataMsg: true,
                        hasData: false,
                        msgChecked: 'Invalid year value! Please enter exactly 4 digit year.',
                        statusCode: 400
                    });
                });
            });

        })

        describe('Edge Cases (19):', () => {
            const checkEdgeCaseTest = async ({
                idValue = 't01',
                bodyValue = {},
                statusCode = 200,
                resultMsg = 'Task updated successfully!'
            }) => {
                setUpMockData();

                const bodyContent = { ...mockData[0], ...bodyValue };
                const req = { params: { id: idValue }, body: bodyContent };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

                await editTask(req, res);

                const response = res.json.mock.calls[0][0];
                const { message, task } = response;

                expect(res.status).toHaveBeenCalledWith(statusCode);
                checkDataIsEqual(message, resultMsg);

                Object.entries(bodyContent).forEach(([key, value]) => {
                    checkDataIsEqual(task[key], value);
                });
            };

            // update task when the task array is empty
            it('should return 404 when task array is empty', async () => {
                await checkUpdateTaskTestCase({
                    data: [],
                    statusCode: 404,
                    hasDataMsg: true,
                    hasData: false,
                    msgChecked: 'Task not found.'
                });
            });

            const taskPositions = [{ name: 'first', index: 0 }, { name: 'last', index: -1 }];
            // update the first and last task in the task list
            taskPositions.forEach(({ name, index }) => {
                it(`should successfully update the ${name} task in the task list`, async () => {
                    const multipleMockData = [mockData[0], { ...mockData[0], id: 't02', name: 'Test2 Task' }];
                    const updatedTask = { ...multipleMockData[index < 0 ? 1 : index], name: 'Updated task' };

                    await checkUpdateTaskTestCase({
                        data: multipleMockData,
                        idValue: updatedTask.id,
                        bodyValue: updatedTask,
                        hasDataMsg: true,
                        dataChecked: updatedTask
                    });
                });
            });

            const taskFields = [
                // task name
                { fieldName: 'task name', field: 'name', value: '!@#$%^&*()', description: 'contains special characters' },
                { fieldName: 'task name', field: 'name', value: 'Donald Trump Space X', description: 'contains spaces between each word' },
                { fieldName: 'task name', field: 'name', value: 'a', description: 'contains exactly 1 character' },
                { fieldName: 'task name', field: 'name', value: 'a'.repeat(100), description: 'contains exactly 100 characters' },
                // category ID
                { fieldName: 'category ID', field: 'categoryId', value: '1', description: 'is at minimum ID (1-5)' },
                { fieldName: 'category ID', field: 'categoryId', value: '5', description: 'is at maximum ID (1-5)' },
                // subject ID
                { fieldName: 'subject ID', field: 'subjectId', value: '1', description: 'is at minimum ID (1-8)' },
                { fieldName: 'subject ID', field: 'subjectId', value: '8', description: 'is at maximum ID (1-8)' },
                // priority ID
                { fieldName: 'priority ID', field: 'priorityId', value: '1', description: 'is at minimum ID (1-3)' },
                { fieldName: 'priority ID', field: 'priorityId', value: '3', description: 'is at maximum ID (1-3)' },
                // status ID
                { fieldName: 'status ID', field: 'statusId', value: '1', description: 'is at minimum ID (1-3)' },
                { fieldName: 'status ID', field: 'statusId', value: '3', description: 'is at maximum ID (1-3)' },
                // month
                { fieldName: 'month', field: 'month', value: 'Jan', description: 'is at first month (Jan-Dec)' },
                { fieldName: 'month', field: 'month', value: 'Dec', description: 'is at last month (Jan-Dec)' },
                // year
                { fieldName: 'year', field: 'year', value: '0000', description: 'is at minimum four-digit year' },
                { fieldName: 'year', field: 'year', value: '9999', description: 'is at maximum four-digit year' }
            ];
            // fields boundary validations
            taskFields.forEach(({ fieldName, field, value, description }) => {
                describe(`${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)}`, () => {
                    it(`should successfully update task when ${fieldName} ${description}`, async () => {
                        await checkEdgeCaseTest({
                            bodyValue: field === 'subjectId'
                                ? { [field]: value, categoryId: '2' }
                                : { [field]: value }
                        });
                    });
                });
            });


        })

        describe('Error Handling and Exceptions Validations (5):', () => {
            const checkDataWithMockValue = async ({
                errorValue,
                statusCode = 400,
                msg,
                isRejectedValue = false
            }) => {
                if (isRejectedValue) {
                    fs.readFile.mockRejectedValue(errorValue);
                } else {
                    fs.readFile.mockResolvedValue(errorValue);
                }

                const req = { params: { id: 't01' }, body: mockData[0] };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

                await editTask(req, res);

                expect(res.status).toHaveBeenCalledWith(statusCode);
                checkDataIsEqual(res.json.mock.calls[0][0].message, msg)
            }

            // invalid JSON syntax (missing curly braces)
            it('should return 400 when JSON syntax is invalid', async () => {
                await checkDataWithMockValue({
                    errorValue: '{invalid',
                    msg: 'Invalid JSON syntax'
                })
            });
            // invalid json structure (missing [] at the front)
            it('should return 400 when JSON structure is invalid', async () => {
                await checkDataWithMockValue({
                    errorValue: '{}',
                    msg: 'Invalid JSON structure'
                })
            });
            // no data in json file (e.g. file existed but no content inside the file)
            it('should return 400 when JSON file is empty', async () => {
                await checkDataWithMockValue({
                    errorValue: '',
                    msg: 'Empty JSON file'
                })
            });
            // missing fields (undefined)
            it('should return 400 when task fields are missing', async () => {
                await checkDataWithMockValue({
                    errorValue: JSON.stringify([{ id: 't01', name: 'Test Task' }]),
                    msg: 'Missing data field(s) of a task!'
                })
            });
            // task.json does not exist
            it('should return 404 when the task file does not exist', async () => {
                const error = new Error('File not found');
                error.code = 'ENOENT';

                await checkDataWithMockValue({
                    errorValue: error,
                    statusCode: 404,
                    msg: 'No task found to edit.',
                    isRejectedValue: true
                })
            });
        });
    });
});