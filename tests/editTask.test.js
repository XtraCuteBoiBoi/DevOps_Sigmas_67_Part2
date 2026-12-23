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

    const defaultBody = {
        name: "Test Task",
        categoryId: "1",
        subjectId: null,
        priorityId: "1",
        statusId: "2",
        month: "Nov",
        year: "2026",
        hour: "14:00",
    };

    const setUpMockData = (data = mockData) => {
        fs.readFile.mockResolvedValue(JSON.stringify(data));
        fs.writeFile.mockResolvedValue();
    };

    const checkDataIsEqual = (response, value) => {
        expect(response).toEqual(value)
    };

    const checkDataToBe = (response, value) => {
        expect(response).toBe(value)
    }

    // Reset mocks before each test to avoid "leaking" state between tests
    beforeEach(() => {
        jest.resetAllMocks();
    });

    describe('Get Task By ID', () => {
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
        describe('Positive Cases', () => {
            // successfully retrieve task by ID
            it('should retrieve task by ID', async () => {
                await getTaskByIdRequest({ dataChecked: mockData.find(task => String(task.id) === "t01") })
            });
        });
        describe('Negative Cases', () => {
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

        describe('Edge Cases', () => {
            const multipleMockData = [
                {
                    id: "t01",
                    name: "FWEB Project Proposal",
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
            // only 1 task exists in task.json
            it('should retrieve a task when only one task exists', async () => {
                await getTaskByIdRequest({ idValue: 't01', dataChecked: mockData[0] })
            });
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

        describe('Error Handling and Exceptions Validations', () => {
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
            // invalid JSON syntax (missing curly braces)
            it('should return 400 when task.json contains invalid JSON syntax', async () => {
                await getTaskByIdRequest({
                    rawData: '{invalid JSON',
                    statusCode: 400,
                    hasResMsg: true,
                    dataChecked: 'Invalid JSON syntax'
                });
            });
            // incomplete structure
            it('should return 500 when task.json contains an invalid JSON structure', async () => {
                await getTaskByIdRequest({
                    rawData: '{}',
                    statusCode: 500,
                    noDataExist: true,
                    hasResMsg: true,
                    dataChecked: 'Invalid JSON structure'
                });
            });
            // content is empty but task.json exists
            it('should return 500 when task.json is empty', async () => {
                await getTaskByIdRequest({
                    statusCode: 500,
                    rawData: '',
                    hasResMsg: true,
                    dataChecked: 'Empty JSON file'
                })
            });
            // data contain missing fields
            it('should return 500 when task data contains missing fields', async () => {
                await getTaskByIdRequest({
                    statusCode: 500,
                    rawData: JSON.stringify([{ id: 't01', name: 'Test Task' }]),
                    hasResMsg: true,
                    dataChecked: 'Missing data field(s) of a task!'
                })
            });
        })
    })

    describe('Update Task By ID', () => {
        // Positive cases
        describe('Positive Cases', () => {
            const createReq = (idValue, bodyValue) => ({
                params: { id: idValue },
                body: bodyValue
            });

            // update task that has 1 task exists in mockData
            it('should update the task when only one task exists', async () => {
                setUpMockData()

                const req = createReq('t01', {
                    name: 'Edited Task Name',
                    categoryId: "3",
                    subjectId: null,
                    priorityId: "2",
                    statusId: "3",
                    month: "Dec",
                    year: "2026",
                    hour: "15:00"
                })

                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

                await editTask(req, res);

                expect(res.status).toHaveBeenCalledWith(200);
                // Extract the response
                const response = res.json.mock.calls[0][0];
                const { message, task } = response;
                const { id, name, categoryId, subjectId, priorityId, statusId, month, year, hour } = task;

                // check current data fields is matched with updated values
                checkDataIsEqual(message, 'Task updated successfully!')
                checkDataIsEqual(id, 't01');
                checkDataIsEqual(name, 'Edited Task Name');
                checkDataIsEqual(categoryId, '3');
                checkDataIsEqual(subjectId, null);
                checkDataIsEqual(priorityId, '2')
                checkDataIsEqual(statusId, '3')
                checkDataIsEqual(month, 'Dec')
                checkDataIsEqual(year, '2026')
                checkDataIsEqual(hour, '15:00')
            });
            // update task that has 2 task exists in mockData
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
                ]
                setUpMockData(multipleMockData);

                const req = {
                    params: { id: "t01" },
                    body: {
                        name: 'Edited Task Name',
                        categoryId: "3",
                        subjectId: null,
                        priorityId: "2",
                        statusId: "3",
                        month: "Dec",
                        year: "2026",
                        hour: "15:00"
                    }
                };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
                await editTask(req, res);
                expect(res.status).toHaveBeenCalledWith(200);

                const response = res.json.mock.calls[0][0];
                const { message, task } = response;
                const { id, name, categoryId, subjectId, priorityId, statusId, month, year, hour } = task;
                // 1st data (to be updated)
                checkDataIsEqual(message, 'Task updated successfully!')
                checkDataIsEqual(id, 't01');
                checkDataIsEqual(name, 'Edited Task Name');
                checkDataIsEqual(categoryId, '3');
                checkDataIsEqual(subjectId, null);
                checkDataIsEqual(priorityId, '2')
                checkDataIsEqual(statusId, '3')
                checkDataIsEqual(month, 'Dec')
                checkDataIsEqual(year, '2026')
                checkDataIsEqual(hour, '15:00')

                // 2nd data (remains unchanged)
                const savedData = JSON.parse(fs.writeFile.mock.calls[0][1]);
                const secondTask = savedData[1]
                checkDataToBe(secondTask.id, 't02');
                checkDataToBe(secondTask.name, 'Test2 Task');
                checkDataToBe(secondTask.categoryId, '2');
                checkDataToBe(secondTask.subjectId, '3');
                checkDataToBe(secondTask.priorityId, '1')
                checkDataToBe(secondTask.statusId, '2')
                checkDataToBe(secondTask.month, 'Oct')
                checkDataToBe(secondTask.year, '2026')
                checkDataToBe(secondTask.hour, '11:00')
            });
            // update task when only selected values are changed
            it('should successfully update a task when changing to Academic category with a subject', async () => {
                setUpMockData()
                const req = {
                    params: { id: "t01" },
                    body: {
                        name: "Test Task",
                        categoryId: "2",
                        subjectId: "3",
                        priorityId: "1",
                        statusId: "2",
                        month: "Nov",
                        year: "2026",
                        hour: "14:00"
                    }
                };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
                await editTask(req, res);
                expect(res.status).toHaveBeenCalledWith(200);

                const response = res.json.mock.calls[0][0];
                const { message, task } = response;
                const { id, name, categoryId, subjectId, priorityId, statusId, month, year, hour } = task;

                checkDataIsEqual(message, 'Task updated successfully!')
                checkDataIsEqual(id, 't01');
                checkDataIsEqual(name, 'Test Task');
                checkDataIsEqual(categoryId, '2');
                checkDataIsEqual(subjectId, '3');
                checkDataIsEqual(priorityId, '1')
                checkDataIsEqual(statusId, '2')
                checkDataIsEqual(month, 'Nov')
                checkDataIsEqual(year, '2026')
                checkDataIsEqual(hour, '14:00')
            });
        });

        describe('Negative Cases', () => {

            const checkNegativeCaseTest = async ({
                idValue = 't01',
                bodyValue = {},
                statusCode = 400,
                errorMsg
            }) => {
                setUpMockData();

                const req = { params: { id: idValue }, body: { ...defaultBody, ...bodyValue } };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
                await editTask(req, res);
                expect(res.status).toHaveBeenCalledWith(statusCode);

                const response = res.json.mock.calls[0][0];
                // console.log('nice', response)
                checkDataIsEqual(response.message, errorMsg)
            }

            // invalid task id format
            it('should return 400 when task has an invalid ID format', async () => {
                await checkNegativeCaseTest({
                    idValue: 'jorellss',
                    errorMsg: 'Invalid task id. Please ensure you are updating a task in a correct id format.'
                })
            });
            // task does not exist in task.json
            it('should return 404 when task is not found', async () => {
                await checkNegativeCaseTest({
                    idValue: 't200',
                    statusCode: 404,
                    errorMsg: 'Task not found.'
                })
            });
            const requiredFields = [
                'name',
                'categoryId',
                'priorityId',
                'statusId',
                'month',
                'year',
                'hour'
            ];
            // submitting a form with empty values
            requiredFields.forEach((field) => {
                it(`should return 400 when ${field} is null`, async () => {
                    await checkNegativeCaseTest({
                        bodyValue: {
                            // use value as property name
                            [field]: null
                        },
                        errorMsg: 'Invalid value. The value cannot be null.'
                    })
                })
            })
            // task name length exceeds 100 characters
            it('should return 404 when task name exceeds 100 characters', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        name: "a".repeat(200)
                    },
                    statusCode: 404,
                    errorMsg: 'Task name must be 100 characters or fewer.'
                })
            });
            // 'Academic' category requires a subject
            it('should return 400 when an academic task has no subject selected', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        categoryId: "2",
                        subjectId: null
                    },
                    errorMsg: 'Academic category requires a subject.'
                })
            });
            // empty values are submitted
            it('should return 400 when required fields contain empty strings', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        name: "",
                        categoryId: "",
                        priorityId: "",
                        statusId: "",
                        month: "",
                        year: "",
                        hour: "",
                    },
                    errorMsg: 'Value(s) cannot be an empty string! Please enter a value.'
                })
            });
            // selected category ID is not within the predefined value range provided
            it('should return 400 when the category ID is outside the allowed range (1-5)', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        categoryId: "20"
                    },
                    errorMsg: 'Invalid category option! Please choose the category from the dropdown menu.'
                })
            });
            // selected subject ID is not within the predefined value range provided
            it('should return 400 when the subject ID is outside the allowed range (1-8)', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        subjectId: '20'
                    },
                    errorMsg: 'Invalid subject option! Please choose the subject from the dropdown menu.'
                })
            })
            // selected priority ID is not within the predefined value range provided
            it('should return 400 when the priority ID is outside the allowed range (1-3)', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        priorityId: "20"
                    },
                    errorMsg: 'Invalid priority option! Please choose the priority from the dropdown menu.'
                })
            });
            // selected status ID is not within the predefined value range provided
            it('should return 400 when the status ID is outside the allowed range (1-3)', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        statusId: "20"
                    },
                    errorMsg: 'Invalid status option! Please choose the status from the dropdown menu.'
                })
            });
            // invalid month value (letters)
            it('should return 400 when the month is outside of the allowed range (Jan-Dec)', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        month: "Trump"
                    },
                    errorMsg: 'Invalid month value! Please select a valid month value.'
                })
            });
            // not a 4-digit year number
            it('should return 400 when the year is not exactly four digits', async () => {
                await checkNegativeCaseTest({
                    bodyValue: {
                        year: "99999"
                    },
                    statusCode: 400,
                    errorMsg: 'Invalid year value! Please enter exactly 4 digit year.'
                })
            });
        })

        describe('Edge Cases', () => {
            const checkEdgeCaseTest = async ({
                idValue = 't01',
                bodyValue = {},
                statusCode = 200,
                resultMsg = 'Task updated successfully!'
            }) => {
                setUpMockData()

                const bodyContent = { ...defaultBody, ...bodyValue }

                const req = { params: { id: idValue }, body: bodyContent };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
                await editTask(req, res);
                expect(res.status).toHaveBeenCalledWith(statusCode);

                const response = res.json.mock.calls[0][0];
                const { message, task } = response;

                checkDataIsEqual(message, resultMsg)
                // iterate each property and check if the result is matched with the value
                Object.entries(bodyContent).forEach(([key, value]) => checkDataIsEqual(task[key], value));
            }
            // update task when task name contains 100 characters (test at the limit)
            it('should successfully update a task when the task name contains exactly 100 characters', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        name: 'a'.repeat(100),
                    }
                })
            });
            // update task when category ID is at 1 (min value)
            it('should successfully update a task when the category ID is at minimum ID (1-5)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        categoryId: '1'
                    }
                })
            });
            // update task when category ID is at 5 (max value)
            it('should successfully update a task when the category ID is at maximum ID (1-5)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        categoryId: '5'
                    }
                })
            });
            // update task when subject ID is at 1 (min value)
            it('should successfully update a task when the subject ID is at minimum ID (1-8)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        subjectId: '1'
                    }
                })
            });
            // update task when subject ID is at 8 (max value)
            it('should successfully update a task when the subject ID is at maximum ID (1-8)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        subjectId: '8'
                    }
                })
            });
            // update task when priority ID is at 1 (min value)
            it('should successfully update a task when the priority ID is at minimum ID (1-3)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        priorityId: '1'
                    }
                })
            });
            // update task when priority ID is at 3 (max value)
            it('should successfully update a task when the priority ID is at maximum ID (1-3)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        priorityId: '3'
                    }
                })
            });
            // update task when status ID is at 1 (min value)
            it('should successfully update a task when the status ID is at minimum ID (1-3)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        statusId: '1'
                    }
                })
            });
            // update task when status ID is at 3 (max value)
            it('should successfully update a task when the status ID is at maximum ID (1-3)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        statusId: '3'
                    }
                })
            });
            // update task when month is on Jan (min value)
            it('should successfully update a task when the month is at first month (Jan-Dec)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        month: 'Jan'
                    }
                })
            });
            // update task when month is on Dec (max value)
            it('should successfully update a task when the month is at last month (Jan-Dec)', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        month: 'Dec'
                    }
                })
            });
            // update task when year is at 0000 (min value)
            it('should successfully update a task when the year is at minimum four-digit year', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        year: '0000'
                    }
                })
            });
            // update task when year is at 9999 (max value)
            it('should successfully update a task when the year is at maximum four-digit year', async () => {
                await checkEdgeCaseTest({
                    bodyValue: {
                        year: '9999'
                    }
                })
            });
            // update task when the task array is empty
            it('should return 404 when task array is empty', async () => {
                setUpMockData([]);

                const req = { params: { id: 't01' }, body: { ...defaultBody } };
                const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
                await editTask(req, res);

                expect(res.status).toHaveBeenCalledWith(404);
                expect(res.json).toHaveBeenCalledWith({ message: 'Task not found.' });
            });
        })

        describe('Error Handling and Exceptions Validations', () => {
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

                const req = { params: { id: 't01' }, body: defaultBody };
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
            it('should return 500 when JSON structure is invalid', async () => {
                await checkDataWithMockValue({
                    errorValue: '{}',
                    statusCode: 500,
                    msg: 'Invalid JSON structure'
                })
            });
            // no data in json file (e.g. file existed but no content inside the file)
            it('should return 500 when the JSON file is empty', async () => {
                await checkDataWithMockValue({
                    errorValue: '',
                    statusCode: 500,
                    msg: 'Empty JSON file'
                })
            });
            // missing fields (undefined)
            it('should return 500 when task fields are missing', async () => {
                await checkDataWithMockValue({
                    errorValue: JSON.stringify([{ id: 't01' }]),
                    statusCode: 500,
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
            it('should return 500 when the task file cannot be read due to permission error', async () => {
                const error = new Error('Permission denied');
                error.code = 'EACCES';

                await checkDataWithMockValue({
                    errorValue: error,
                    statusCode: 500,
                    msg: 'Permission denied',
                    isRejectedValue: true
                });
            });
        })
    })
});