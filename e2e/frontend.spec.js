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
        { id: "t01", name: "FWEB Project Proposal", categoryId: "1", subjectId: null, priorityId: "1", statusId: "2", month: "Nov", year: "2026", hour: "14:00" },
        { id: "t02", name: "ITAD Project Part 1", categoryId: "2", subjectId: "1", priorityId: "2", statusId: "2", month: "Dec", year: "2026", hour: "11:00" },
        { id: "t03", name: "Buy Groceries", categoryId: "1", subjectId: null, priorityId: "1", statusId: "3", month: "Nov", year: "2026", hour: "14:00" },
        { id: "t04", name: "Buy Groceries at NTUC", categoryId: "4", subjectId: null, priorityId: "1", statusId: "1", month: "Oct", year: "2026", hour: "14:00" },
        { id: "t05", name: "Watch movies with friends", categoryId: "5", subjectId: null, priorityId: "2", statusId: "2", month: "Nov", year: "2026", hour: "14:00" },
    ];
    await fs.writeFile(TASKS_FILE, JSON.stringify(initialData, null, 2), 'utf-8',);
    console.log('task.json initialized');
});

test.describe('Task Manager Frontend Tests', () => {

    const dialogPrompt = ({ msg, page }) => {
        page.once('dialog', async dialog => {
            expect(dialog.message()).toBe(msg);
            await dialog.accept();
        });
    }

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
            // task not found
            test('Display error in console when task is not found', async ({ page }) => {
                await page.goto(BASE_URL);
                await page.locator('button[restId="t01"]').evaluate(button => button.setAttribute('restId', 't999'));
                await page.locator('button[restId="t999"]').click();
                await expect(page.locator('#edit-modal-overlay')).not.toBeVisible();
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
                await expect(page.locator('#serverErrText')).toHaveText('Task does not exist in the database.');
            });
        });
        test.describe('Edge Cases', () => {
            // retrieve a task when 1 task exist in task.json
            test('Retrieve a task when only one task exist in task.json', async ({ page }) => {
                const oneTaskExist = [{
                    id: "t01",
                    name: "FWEB Project Proposal",
                    categoryId: "1",
                    subjectId: null,
                    priorityId: "1",
                    statusId: "2",
                    month: "Nov",
                    year: "2026",
                    hour: "14:00"
                }]

                await fs.writeFile(TASKS_FILE, JSON.stringify(oneTaskExist, null, 2), 'utf-8',);
                await page.goto(BASE_URL);

                await expect(page.locator('#taskTableBody')).toBeVisible()
                const row = page.locator('#taskTableBody tr', { hasText: 'FWEB Project Proposal' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                await expect(page.locator('#editName')).toHaveValue('FWEB Project Proposal')
                await expect(page.locator('#editCategory')).toHaveValue('1')
                await expect(page.locator('#editSubject')).toHaveValue('')
                await expect(page.locator('#editPriority')).toHaveValue('1')
                await expect(page.locator('#editStatus')).toHaveValue('2')
                await expect(page.locator('#editEndDate')).toHaveValue('2026-11-01')
                await expect(page.locator('#editEndTime')).toHaveValue('14:00:00')
            })
            // retrieve last task when multiple tasks exist in task.json
            test('Retrieve last task when multiple tasks exist in task.json', async ({ page }) => {
                await page.goto(BASE_URL);

                await expect(page.locator('#taskTableBody')).toBeVisible()

                const row = page.locator('#taskTableBody tr', { hasText: 'Watch movies with friends' });
                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();
                await expect(page.locator('#edit-modal-overlay')).toBeVisible();

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                await expect(page.locator('#editName')).toHaveValue('Watch movies with friends')
                await expect(page.locator('#editCategory')).toHaveValue('5')
                await expect(page.locator('#editSubject')).toHaveValue('')
                await expect(page.locator('#editPriority')).toHaveValue('2')
                await expect(page.locator('#editStatus')).toHaveValue('2')
                await expect(page.locator('#editEndDate')).toHaveValue('2026-11-01')
                await expect(page.locator('#editEndTime')).toHaveValue('14:00:00')
            })
            // subject option is visible for an academic task
            test('Subject displayed for Academic tasks', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                await expect(page.locator('#subject-container')).toBeVisible();
                await expect(page.locator('#editSubject')).toHaveValue('1');
            });
            // subject option is hidden for non-academic task
            test('Subject hidden for non-Academic tasks', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'FWEB Project Proposal' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                await expect(page.locator('#subject-container')).toBeHidden();
                await expect(page.locator('#editSubject')).toHaveValue('');
            });
        })

        test.describe('Error Handling and Exceptions Validations', () => {
            // server not responding
            test('Display error when server returns 500', async ({ page }) => {
                await page.goto(BASE_URL);

                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 500,
                        json: { message: 'Error: Server is not responding.' }
                    });
                });

                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
                await expect(page.locator('#serverErrText')).toHaveText('Could not display data due to server error. Please contact your administrator.');
            });
            // empty JSON file (no any value inside JSON file)
            test('Display error text that returns empty when no contents inside empty JSON file', async ({ page }) => {
                await page.goto(BASE_URL);

                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 500,
                        json: { message: 'Empty JSON file' }
                    });
                });

                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
                await expect(page.locator('#serverErrText')).toHaveText('JSON file is empty. Please provide valid JSON data. Please contact your administrator.');
            });
            // invalid JSON syntax
            test('Display error when server task.json contains invalid JSON syntax', async ({ page }) => {
                await page.goto(BASE_URL);

                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 400,
                        json: { message: 'Invalid JSON syntax' }
                    });
                });

                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('#serverErrText')).toHaveText('Invalid JSON syntax. Please check your task.json file.');
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
            });
            // invalid JSON structure
            test('Display error when server task.json contains invalid JSON structure', async ({ page }) => {
                await page.goto(BASE_URL);

                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 500,
                        json: { message: 'Invalid JSON structure' }
                    });
                });

                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('#serverErrText')).toHaveText('Invalid JSON structure. Please check your task.json file.');
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
            });
            // missing data fields
            test('Display error when task.json contains missing data fields that could not be displayed', async ({ page }) => {
                await page.goto(BASE_URL);

                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 500,
                        json: { message: 'Missing data field(s) of a task!' }
                    });
                });

                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('#serverErrText')).toHaveText('Missing data fields in a task! Please check your task.json file.');
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
            });
            // any errors that does not match any case will display this text instead
            test('Display error when any errors that does not match any errors handling', async ({ page }) => {
                await page.goto(BASE_URL);

                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 500,
                        json: { message: 'This is an error' }
                    });
                });

                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('#serverErrText')).toHaveText('An unexpected error has occured. Please contact your administrator.');
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
            });
        });
    });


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
                dialogPrompt({ page, msg: 'Task updated successfully!' })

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
                await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                await expect(updatedRow.locator('td').nth(3)).toHaveText('High'); // priority
                await expect(updatedRow.locator('td').nth(4)).toHaveText('Completed'); //status
                await expect(updatedRow.locator('td').nth(5)).toHaveText('Feb 2027, 09:00'); // due date
            });
            // update an academic task to non-academic task with no subject selected
            test('Update an academic task to non-academic task with no subject selected', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                await page.locator('#editCategory').selectOption('1');
                await page.locator('#editPriority').selectOption('1');
                await page.locator('#editStatus').selectOption('3');
                await page.locator('#editEndDate').fill('2027-02-04');
                await page.locator('#editEndTime').fill('09:00:00');

                dialogPrompt({ page, msg: 'Task updated successfully!' })

                await page.locator('button:has-text("Update Task")').click();

                await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                await expect(row).toBeVisible();
                await expect(page.locator('#toast')).toBeVisible()
                await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                await expect(row.locator('td').nth(2)).toHaveText('Personal'); // category/subject
                await expect(row.locator('td').nth(3)).toHaveText('High'); // priority
                await expect(row.locator('td').nth(4)).toHaveText('Completed'); //status
                await expect(row.locator('td').nth(5)).toHaveText('Feb 2027, 09:00'); // due date
                await expect(page.locator('#editSubject')).toHaveValue('');
            });
            // update a non-academic task to academic task with a subject selected
            test('Update a non-academic task to academic task with a subject selected', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'Watch movies with friends' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()
                const newName = 'DevOps Project Part 2'

                await page.locator('#editName').fill(newName);
                await page.locator('#editCategory').selectOption('2');
                await page.locator('#editSubject').selectOption('4');
                await page.locator('#editPriority').selectOption('1');
                await page.locator('#editStatus').selectOption('3');
                await page.locator('#editEndDate').fill('2027-02-04');
                await page.locator('#editEndTime').fill('09:00:00');

                dialogPrompt({ page, msg: 'Task updated successfully!' })

                const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                await page.locator('button:has-text("Update Task")').click();
                await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                await expect(updatedRow).toBeVisible();
                await expect(page.locator('#toast')).toBeVisible()
                await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                await expect(updatedRow.locator('td').nth(2)).toHaveText('DVOPS'); // category/subject
                await expect(updatedRow.locator('td').nth(3)).toHaveText('High'); // priority
                await expect(updatedRow.locator('td').nth(4)).toHaveText('Completed'); //status
                await expect(updatedRow.locator('td').nth(5)).toHaveText('Feb 2027, 09:00'); // due date
            });
        });



        test.describe('Negative Cases', () => {
            const taskFields = [
                { title: 'task name', element: '#editName', type: 'input', value: '' },
                { title: 'category', element: '#editCategory', type: 'select', value: '' },
                { title: 'priority', element: '#editPriority', type: 'select', value: '' },
                { title: 'status', element: '#editStatus', type: 'select', value: '' },
                { title: 'end date', element: '#editEndDate', type: 'input', value: '' },
                { title: 'end time', element: '#editEndTime', type: 'input', value: '' },
            ];
            // required field contain empty strings
            taskFields.forEach(({ title, element, type, value }) => {
                test(`Reject updating task when ${title} field contain empty strings`, async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()
                    await expect(page.locator('#edit-modal-overlay')).toBeVisible();

                    if (type === 'select') {
                        await page.locator(element).selectOption(value);
                    } else {
                        await page.locator(element).fill(value);
                    }

                    await page.locator('#edit-modal-overlay').waitFor({ state: "visible", timeout: 10000 });
                    dialogPrompt({ page, msg: 'Value(s) cannot be an empty string! Please enter a value.' })

                    await page.locator('button:has-text("Update Task")').click();
                    await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                })
            })

            const testNegativeTaskName = async ({
                page,
                eleId,
                value,
                alertMsg,
                isSelectOption = false
            }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()
                await expect(page.locator('#edit-modal-overlay')).toBeVisible();

                if (isSelectOption) {
                    await page.locator(eleId).selectOption(value);
                } else {
                    await page.locator(eleId).fill(value);
                }

                dialogPrompt({ page, msg: alertMsg })

                await page.locator('button:has-text("Update Task")').click();
                await page.locator('#edit-modal-overlay').waitFor({ state: "visible", timeout: 10000 });

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                await expect(page.locator(eleId)).toHaveValue(value);
            }

            test.describe('Task Name', () => {
                const taskNameTests = [
                    // reject empty task name 
                    { description: 'Reject an empty task name', value: '', alertMsg: 'Task name must not be empty!' },
                    // reject task name that contains spaces only
                    { description: 'Reject task that contains spaces only for task name', value: ' '.repeat(100), alertMsg: 'Task name must not be empty!' },
                    // task name exceeds 100 characters
                    { description: 'Task name exceeds 100 characters', value: 'a'.repeat(200), alertMsg: 'Task name must be 100 characters or fewer.' },
                ]
                taskNameTests.forEach(({ description, value, alertMsg }) => {
                    test(description, async ({ page }) => {
                        await testNegativeTaskName({
                            page: page,
                            eleId: '#editName',
                            value: value,
                            alertMsg: alertMsg
                        })
                    });
                })
            });

            test.describe('Subject ID Validations', () => {
                test('Reject task when an academic task has no subject selected', async ({ page }) => {
                    await testNegativeTaskName({
                        page: page,
                        eleId: '#editSubject',
                        value: '',
                        alertMsg: 'Error: Academic category requires a subject.',
                        isSelectOption: true
                    })
                })
            })

        });

        test.describe('Edge Cases', () => {
            const testEdgeTaskName = async ({
                page,
                hasNewName = false,
                alertMsg = 'Task updated successfully!',
            }) => {
                await page.goto(BASE_URL);

                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });
                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                const newName = '!@$#%^&&*(*)(||?><'
                await page.locator('#editName').fill(newName);

                dialogPrompt({ page, msg: alertMsg })

                await page.locator('button:has-text("Update Task")').click();
                await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                await expect(updatedRow).toBeVisible();
                await expect(page.locator('#toast')).toBeVisible()
                await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                await expect(updatedRow.locator('td').nth(3)).toHaveText('Medium'); // priority
                await expect(updatedRow.locator('td').nth(4)).toHaveText('Pending'); //status
                await expect(updatedRow.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
            }
            test.describe('Task Name', () => {
                // task name contain special characters
                test('Successfully update task when task name contains special character', async ({ page }) => {
                    await page.goto(BASE_URL);

                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });
                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    const newName = '!@$#%^&&*(*)(||?><'
                    await page.locator('#editName').fill(newName);

                    dialogPrompt({ page, msg: 'Task updated successfully!' })

                    await page.locator('button:has-text("Update Task")').click();
                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                    await expect(updatedRow).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                    await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(updatedRow.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(updatedRow.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(updatedRow.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
                // task name contain spaces between each word
                test('Successfully update task when task name contains spaces between each word', async ({ page }) => {
                    await page.goto(BASE_URL);

                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });
                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    const newName = 'Donald Trump Space X'
                    await page.locator('#editName').fill(newName);

                    dialogPrompt({ page, msg: 'Task updated successfully!' })

                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                    await expect(updatedRow).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                    await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(updatedRow.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(updatedRow.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(updatedRow.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
                // task name contain exactly 1 character
                test('Successfully update task when task name contain exactly 1 character', async ({ page }) => {
                    await page.goto(BASE_URL);

                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });
                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    const newName = 'a'
                    await page.locator('#editName').fill(newName);

                    dialogPrompt({ page, msg: 'Task updated successfully!' })

                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    const updatedRow = page.locator('#taskTableBody tr').filter({ has: page.locator('td:nth-child(2)').getByText('a', { exact: true }) });

                    await expect(updatedRow).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                    await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(updatedRow.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(updatedRow.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(updatedRow.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
                // task name exceeds 100 characters
                test('Successfully update task when task name contain exactly 100 characters', async ({ page }) => {
                    await page.goto(BASE_URL);

                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });
                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    const newName = 'a'.repeat(100)
                    await page.locator('#editName').fill(newName);

                    dialogPrompt({ page, msg: 'Task updated successfully!' })

                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                    await expect(updatedRow).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(updatedRow.locator('td').nth(1)).toHaveText(newName); // task name
                    await expect(updatedRow.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(updatedRow.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(updatedRow.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(updatedRow.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
            });

            test.describe('Category ID', () => {
                // select minimum category ID
                test('Update only category ID to minimum value  (1-5)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editCategory').selectOption('1');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });
                    await expect(page.locator('#editSubject')).toHaveValue('');

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('Personal'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                })
                // select maximum category ID
                test('Update only category ID to maximum value (1-5)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editCategory').selectOption('5');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });
                    await expect(page.locator('#editSubject')).toHaveValue('');

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('Entertainment'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
            });
            test.describe('Subject ID', () => {
                // select minimum subject ID
                test('Update only subject ID to minimum value (1-8)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editSubject').selectOption('1');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                })
                // select maximum subject ID
                test('Update only subject ID to maximum value (1-8)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editSubject').selectOption('8');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();


                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('SCA'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
            });
            test.describe('Priority ID', () => {
                // select minimum priority ID
                test('Update only priority ID to minimum value (1-3)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editPriority').selectOption('1');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();


                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('High'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                })
                // select maximum priority ID
                test('Update only priority ID to maximum value (1-3)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editPriority').selectOption('3');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();


                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Low'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
            });
            test.describe('Status ID', () => {
                // select minimum status ID
                test('Update only status ID to minimum value (1-3)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editStatus').selectOption('1');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();


                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Overdue'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                })
                // select maximum status ID
                test('Update only status ID to maximum value (1-3)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editStatus').selectOption('3');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();


                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Completed'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
            });
            test.describe('Month', () => {
                // select minimum month (Jan)
                test('Update only month to minimum value  (1-12, Jan-Dec)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editEndDate').fill('2026-01-01');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Jan 2026, 11:00'); // due date
                })
                // select maximum month (Dec)
                test('Update only month to maximum value (1-12, Jan-Dec)', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editEndDate').fill('2026-12-01');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();
                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 2026, 11:00'); // due date
                });
            });
            test.describe('Year', () => {
                // select minimum 4 digits year (0001)
                test('Update only year is at minimum value', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editEndDate').fill('0001-12-01');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 0001, 11:00'); // due date
                })
                // select maximum 4 digits year(9999)
                test('Update only year is at maximum value', async ({ page }) => {
                    await page.goto(BASE_URL);
                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                    await page.locator('#editEndDate').fill('9999-12-01');

                    dialogPrompt({ page, msg: 'Task updated successfully!' })
                    await page.locator('button:has-text("Update Task")').click();

                    await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                    await expect(row).toBeVisible();
                    await expect(page.locator('#toast')).toBeVisible()
                    await expect(row.locator('td').nth(1)).toHaveText('ITAD Project Part 1'); // task name
                    await expect(row.locator('td').nth(2)).toHaveText('ITAD'); // category/subject
                    await expect(row.locator('td').nth(3)).toHaveText('Medium'); // priority
                    await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                    await expect(row.locator('td').nth(5)).toHaveText('Dec 9999, 11:00'); // due date
                });
            });

        });
        test.describe('Error Handling and Exceptions Validations', () => {
            test('Display error when server returns 500', async ({ page }) => {
                await page.route('**/tasks/t01', async route => {
                    await route.fulfill({
                        status: 500,
                        json: { message: 'Server error' }
                    });
                });

                await page.goto(BASE_URL);
                await page.locator('button[restId="t01"]').click();
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();
                await expect(page.locator('#serverErrText')).toHaveText("An unexpected error has occured. Please contact your administrator.");

            });
        });
    });

})

