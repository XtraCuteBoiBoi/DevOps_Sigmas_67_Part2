import { test, expect } from '@playwright/test';
import fs from 'fs/promises';
import path from 'path';
const BASE_URL = 'http://localhost:5050';
const TASKS_FILE = path.resolve('utils/task.json');

let originalData;

test.beforeAll(async () => originalData = await fs.readFile(TASKS_FILE, 'utf-8'));
test.afterAll(async () => await fs.writeFile(TASKS_FILE, originalData, 'utf-8'));

test.beforeEach(async () => {
    const initialData = [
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
        },
        {
            id: "t03",
            name: "Buy Groceries",
            categoryId: "1",
            subjectId: null,
            priorityId: "1",
            statusId: "3",
            month: "Nov",
            year: "2026",
            hour: "14:00"
        },
        {
            id: "t04",
            name: "Buy Groceries at NTUC",
            categoryId: "4",
            subjectId: null,
            priorityId: "1",
            statusId: "1",
            month: "Oct",
            year: "2026",
            hour: "14:00"
        },
        {
            id: "t05",
            name: "Watch movies with friends",
            categoryId: "5",
            subjectId: null,
            priorityId: "2",
            statusId: "2",
            month: "Nov",
            year: "2026",
            hour: "14:00"
        },
    ];
    await fs.writeFile(TASKS_FILE, JSON.stringify(initialData, null, 2), 'utf-8',);
    console.log('task.json initialized');
});

test.describe('Task Manager Frontend Tests', () => {

    test.describe('Retrieve Task', () => {
        test.describe('Positive Cases', () => {
            // populate task correctly into modal
            test('Populated task details correctly into the modal', async ({ page }) => {
                await page.goto(BASE_URL);

                await expect(page.locator('#taskTableBody')).toBeVisible()
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();

                await expect(page.locator('#editName')).toHaveValue('ITAD Project Part 1')
                await expect(page.locator('#editCategory')).toHaveValue('2')
                await expect(page.locator('#editSubject')).toHaveValue('1')
                await expect(page.locator('#editPriority')).toHaveValue('2')
                await expect(page.locator('#editStatus')).toHaveValue('2')
                await expect(page.locator('#editEndDate')).toHaveValue('2026-12-01')
                await expect(page.locator('#editEndTime')).toHaveValue('11:00:00')
            })
        });
        test.describe('Negative Cases', () => {
            // test('Server not online', async () => {
            //     const john = await page.goto(BASE_URL);
            //     console.log('adad', john)
            // })
        })
    })

    test.describe('Update Task', () => {
        test.describe('Positive Cases:', () => {
            // update task successfully
            test('Update task successfully', async ({ page }) => {
                await page.goto(BASE_URL);
                // Locate the task to edit
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                // Click the Edit button
                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()
                const newName = 'Updated ITAD Project Part 2';

                // Fill in the updated resource details
                await page.locator('#editName').fill(newName);
                await page.locator('#editPriority').selectOption('1');
                await page.locator('#editStatus').selectOption('3');
                await page.locator('#editEndDate').fill('2027-02-04');
                await page.locator('#editEndTime').fill('09:00:00');

                // Accept the confirmation dialog when it appears
                page.once('dialog', dialog => dialog.accept());

                // Submit the updated resource
                await page.locator('button:has-text("Update Task")').click();

                // Wait for the edit modal to close
                await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                // Locate the updated resource in the table
                const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });
                // Verify that the updated resource is displayed
                await expect(updatedRow).toBeVisible();
                // Verify that the toast notification is displayed
                await expect(page.locator('#toast')).toBeVisible()
                // Verify the updated resource details
                await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // priority
                await expect(updatedRow.locator('td').nth(3)).toHaveText('High'); // priority
                await expect(updatedRow.locator('td').nth(4)).toHaveText('Completed'); //status
                await expect(updatedRow.locator('td').nth(5)).toHaveText('Feb 2027, 09:00'); // due date
            });

        });

        test.describe('Negative Cases', () => {
            // update task successfully
            test('subject displayed for Academic task', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()
                const newName = 'Updated ITAD Project Part 2';

                await page.locator('#editName').fill(newName);
                await page.locator('#editPriority').selectOption('1');
                await page.locator('#editStatus').selectOption('3');
                await page.locator('#editEndDate').fill('2027-02-04');
                await page.locator('#editEndTime').fill('09:00:00');

                page.once('dialog', dialog => dialog.accept());

                await page.locator('button:has-text("Update Task")').click();
                await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                await expect(updatedRow).toBeVisible();
                await expect(page.locator('#toast')).toBeVisible()
                await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // priority
                await expect(updatedRow.locator('td').nth(3)).toHaveText('High'); // priority
                await expect(updatedRow.locator('td').nth(4)).toHaveText('Completed'); //status
                await expect(updatedRow.locator('td').nth(5)).toHaveText('Feb 2027, 09:00'); // due date
            });
        });
    });
});