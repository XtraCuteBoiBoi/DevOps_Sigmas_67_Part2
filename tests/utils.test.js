// Import required modules and utilities
const fs = require('fs').promises;
const { editTask } = require('../utils/WeiYeUtil');
// Mock the 'fs' module so we don't interact with the real file system.
// Instead, we simulate how readFile and writeFile should behave.
jest.mock('fs', () => ({
    promises: {
        readFile: jest.fn(),
        writeFile: jest.fn(),
    }
}));

// const req = {
//     params: { id: "t01" },
//     body: {
//         name: 'Edited Task Name',
//         categoryId: "3",
//         subjectId: null,
//         priorityId: "2",
//         statusId: "3",
//         month: "Dec",
//         year: "2026",
//         hour: "15:00"
//     }
// };

describe('Unit Tests for Edit Task', () => {
    let mockData = [{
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

    const setUpMockData = () => {
        fs.readFile.mockResolvedValue(JSON.stringify(mockData));
        fs.writeFile.mockResolvedValue();
    };

    const checkDataIsEqual = (response, value) => {
        expect(response).toEqual(value)
    };

    // Reset mocks before each test to avoid "leaking" state between tests
    beforeEach(() => {
        jest.resetAllMocks();
    });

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
            mockData = [{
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
                name: "Test2 Task",
                categoryId: "2",
                subjectId: "3",
                priorityId: "1",
                statusId: "2",
                month: "Oct",
                year: "2026",
                hour: "11:00"
            },
            ]
            setUpMockData()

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
        // update task that has made no changes
        it('editTask should update the task when no changes being made', async () => {
            setUpMockData()

            const req = {
                params: { id: "t01" },
                body: {
                    name: "Test Task",
                    categoryId: "1",
                    subjectId: null,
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
            // Extract the response
            const response = res.json.mock.calls[0][0];
            const { message, task } = response;
            const { id, name, categoryId, subjectId, priorityId, statusId, month, year, hour } = task;

            // check current data fields is matched with updated values
            checkDataIsEqual(message, 'Task updated successfully!')
            checkDataIsEqual(id, 't01');
            checkDataIsEqual(name, 'Test Task');
            checkDataIsEqual(categoryId, '1');
            checkDataIsEqual(subjectId, null);
            checkDataIsEqual(priorityId, '1')
            checkDataIsEqual(statusId, '2')
            checkDataIsEqual(month, 'Nov')
            checkDataIsEqual(year, '2026')
            checkDataIsEqual(hour, '14:00')
        });
    });

    describe('Negative Cases', () => {
        it('editTask should')
    })

});