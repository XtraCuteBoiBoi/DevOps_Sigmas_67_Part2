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
describe('Unit Tests for Utils', () => {
    // Reset mocks before each test to avoid "leaking" state between tests
    beforeEach(() => {
        jest.resetAllMocks();
    });
    it('editTask should update resource', async () => {
        const mockData = JSON.stringify([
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
            }

        ]);
        fs.readFile.mockResolvedValue(mockData);
        fs.writeFile.mockResolvedValue();
        const req = {
            params: {
                id: "t01"
            },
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

        // Verify success message and that the last task matches our input
        expect(response.message).toEqual('Task updated successfully!');
        expect(response.task.name).toEqual('Edited Task Name');
    });
});