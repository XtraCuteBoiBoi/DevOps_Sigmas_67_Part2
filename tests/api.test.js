const request = require('supertest');
const { app, server } = require('../index');

// Close server after all tests complete
afterAll(() => server.close());

describe('Task Manager API', () => {
    let taskId = 't01';


    // Test case to verify that an existing resource can be updated
    it('PUT /tasks/:id should update task', async () => {
        // Define the updated data for the resource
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

        // Send a PUT request to update the resource by ID
        const res = await request(app).put(`/tasks/${taskId}`).send(updatedTask);

        // Check that the task returned a 200 (OK) status
        expect(res.status).toBe(200);

        // Verify that the task's name was updated successfully
        expect(res.body.task.name).toBe('Updated API')
    })
})