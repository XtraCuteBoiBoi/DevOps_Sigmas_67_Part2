import './playwright-coverage.js'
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
    // https://playwright.dev/docs/events
    const dialogPrompt = ({ msg, page }) => {
        // page.once('dialog', async dialog => {
        //     expect(dialog.message()).toBe(msg);
        //     await dialog.accept();
        // });
        const dialogPromise = page.waitForEvent('dialog');
        return dialogPromise.then(async dialog => {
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
            // remains unchanged when clicked on close button in modal
            test('Task details remains unchanged when clicking on close button', async ({ page }) => {
                await page.goto(BASE_URL);
                await expect(page.locator('#taskTableBody')).toBeVisible();

                const row = page.locator('#taskTableBody tr', { hasText: 'FWEB Project Proposal' });
                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();

                await expect(page.locator('#editName')).toHaveValue('FWEB Project Proposal');
                await expect(page.locator('#editCategory')).toHaveValue('1');
                await expect(page.locator('#editSubject')).toHaveValue('');
                await expect(page.locator('#editPriority')).toHaveValue('1');
                await expect(page.locator('#editStatus')).toHaveValue('2');
                await expect(page.locator('#editEndDate')).toHaveValue('2026-11-01');
                await expect(page.locator('#editEndTime')).toHaveValue('14:00:00');

                await page.locator('#edit-modal .modal-header-wrapper button').click();

                await expect(page.locator('#edit-modal-overlay')).toBeHidden();

                await expect(row.locator('td').nth(1)).toHaveText('FWEB Project Proposal'); // task name
                await expect(row.locator('td').nth(2)).toHaveText('Personal'); // category/subject
                await expect(row.locator('td').nth(3)).toHaveText('High'); // priority
                await expect(row.locator('td').nth(4)).toHaveText('Pending'); //status
                await expect(row.locator('td').nth(5)).toHaveText('Nov 2026, 14:00'); // due date
            })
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
                const dialogPromise = dialogPrompt({ page, msg: 'Task updated successfully!' })

                // Submit the updated resource
                await page.locator('button:has-text("Update Task")').click();
                await dialogPromise;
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

                const dialogPromise = dialogPrompt({ page, msg: 'Task updated successfully!' })

                await page.locator('button:has-text("Update Task")').click();
                await dialogPromise;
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

                const dialogPromise = dialogPrompt({ page, msg: 'Task updated successfully!' })

                const updatedRow = page.locator('#taskTableBody tr', { hasText: newName });

                await page.locator('button:has-text("Update Task")').click();
                await dialogPromise;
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

                    await page.locator('button:has-text("Update Task")').click();

                    await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                    await expect(page.locator(element)).toHaveValue(value)
                })
            })

            const testNegativeTestCase = async ({
                page,
                eleId,
                value,
                isSelectOption = false,
                alertMsg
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
                const dialogPromise = dialogPrompt({ page, msg: alertMsg });
                // expect(await page.locator(eleId).evaluate(element => element.validity.valueMissing)).toBe(true);

                await page.locator('button:has-text("Update Task")').click();
                await dialogPromise;

                await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                await expect(page.locator(eleId)).toHaveValue(value);
            }

            test.describe('Task Name', () => {
                const taskNameTests = [
                    // reject task name that contains spaces only
                    { description: 'Reject task that contains spaces only for task name', value: ' '.repeat(100), alertMsg: 'Task name must not be empty!' },
                    // task name exceeds 100 characters
                    { description: 'Task name exceeds 100 characters', value: 'a'.repeat(200), alertMsg: 'Task name must be 100 characters or fewer.' },
                ]
                taskNameTests.forEach(({ description, value, alertMsg }) => {
                    test(description, async ({ page }) => {
                        await testNegativeTestCase({
                            page: page,
                            eleId: '#editName',
                            value: value,
                            alertMsg: alertMsg
                        })
                    });
                });
                // reject empty task name (separate test as this uses required form HTML)
                test('Reject an empty task name', async ({ page }) => {
                    await page.goto(BASE_URL);

                    const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                    await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();

                    const nameField = page.locator('#editName');
                    await nameField.fill('');
                    expect(await nameField.evaluate(element => element.validity.valueMissing)).toBe(true);

                    await page.locator('button:has-text("Update Task")').click();
                    await expect(page.locator('#edit-modal-overlay')).toBeVisible();
                    await expect(nameField).toHaveValue('');
                });
            });

            test.describe('Subject ID Validations', () => {
                test('Reject task when an academic task has no subject selected', async ({ page }) => {
                    await testNegativeTestCase({
                        page: page,
                        eleId: '#editSubject',
                        value: '',
                        alertMsg: 'Academic category requires a subject.',
                        isSelectOption: true
                    })
                })
            })
        });

        test.describe('Edge Cases', () => {
            const testUpdateTaskEdgeCase = async ({
                page,
                fieldEleID,
                newName = 'ITAD Project Part 1',
                value,
                expectedTask = {},
                hasOneCharacter = false,
                alertMsg = 'Task updated successfully!',
            }) => {
                await page.goto(BASE_URL);

                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });
                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click()

                const fieldLocator = page.locator(`#edit${fieldEleID}`)

                if (fieldEleID === 'Name') {
                    await fieldLocator.fill(newName);
                } else if (fieldEleID === 'EndDate' || fieldEleID === 'EndTime') {
                    await fieldLocator.fill(value);
                } else {
                    await fieldLocator.selectOption(value);
                }

                const dialogPromise = dialogPrompt({ page, msg: alertMsg })

                await page.locator('button:has-text("Update Task")').click();
                await dialogPromise;
                await page.locator('#edit-modal-overlay').waitFor({ state: 'hidden', timeout: 10000 });

                let updatedRow;
                if (hasOneCharacter) {
                    updatedRow = page.locator('#taskTableBody tr').filter({ has: page.locator('td:nth-child(2)').getByText('a', { exact: true }) });
                } else {
                    updatedRow = page.locator('#taskTableBody tr', { hasText: newName });
                };

                await expect(updatedRow).toBeVisible();
                await expect(page.locator('#toast')).toBeVisible()

                const tdNums = {
                    name: 1,
                    category: 2,
                    priority: 3,
                    status: 4,
                    dueDate: 5
                };

                for (const [key, num] of Object.entries(tdNums)) {
                    await expect(updatedRow.locator('td').nth(num)).toHaveText(expectedTask[key]);
                }
            }

            test.describe('Task Name', () => {
                const taskNameEdgeField = [
                    // task name contain special characters
                    { description: 'special character', testName: '!@$#%^&&*(*)(||?><', hasOneChar: false },
                    // task name contain spaces between each word
                    { description: 'spaces between each word', testName: 'Donald Trump Space X', hasOneChar: false },
                    // task name contain exactly 1 character
                    { description: 'exactly 1 character', testName: 'a', hasOneChar: true },
                    // task name exceeds 100 characters
                    { description: 'exactly 100 characters', testName: 'a'.repeat(100), hasOneChar: false },
                ]
                taskNameEdgeField.forEach(({ description, testName, hasOneChar }) => {
                    test(`Successfully update task when task name contains ${description}`, async ({ page }) => {
                        hasOneChar
                            ? await testUpdateTaskEdgeCase({
                                page: page,
                                fieldEleID: 'Name',
                                newName: testName,
                                hasOneCharacter: true,
                                expectedTask: {
                                    name: testName,
                                    category: 'ITAD',
                                    priority: 'Medium',
                                    status: 'Pending',
                                    dueDate: 'Dec 2026, 11:00'
                                }
                            })
                            : await testUpdateTaskEdgeCase({
                                page: page,
                                fieldEleID: 'Name',
                                newName: testName,
                                expectedTask: {
                                    name: testName,
                                    category: 'ITAD',
                                    priority: 'Medium',
                                    status: 'Pending',
                                    dueDate: 'Dec 2026, 11:00'
                                }
                            })
                    });
                });
            });

            test.describe('Category ID', () => {
                const categoryTestCases = [
                    { description: 'Personal category', value: '1', expected: 'Personal' },
                    { description: 'Academic category', value: '2', expected: 'ITAD' },
                    { description: 'Work category', value: '3', expected: 'Work' },
                    { description: 'Errands category', value: '4', expected: 'Errands' },
                    { description: 'Entertainment category', value: '5', expected: 'Entertainment' }
                ];
                categoryTestCases.forEach(({ description, value, expected }) => {
                    test(`Update cateogry ID to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page: page,
                            fieldEleID: 'Category',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: expected,
                                priority: 'Medium',
                                status: 'Pending',
                                dueDate: 'Dec 2026, 11:00'
                            }
                        });

                    });
                });
            });
            test.describe('Subject ID', () => {
                const subjectTestCases = [
                    { description: 'ITAD subject', value: '1', expected: 'ITAD' },
                    { description: 'MLDP subject', value: '2', expected: 'MLDP' },
                    { description: 'FWEB subject', value: '3', expected: 'FWEB' },
                    { description: 'DVOPS subject', value: '4', expected: 'DVOPS' },
                    { description: 'CMATH subject', value: '5', expected: 'CMATH' },
                    { description: 'PROCOMM subject', value: '6', expected: 'PROCOMM' },
                    { description: 'GL subject', value: '7', expected: 'GL' },
                    { description: 'SCA subject', value: '8', expected: 'SCA' }
                ];
                subjectTestCases.forEach(({ description, value, expected }) => {
                    test(`Update subject ID to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page: page,
                            fieldEleID: 'Subject',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: expected,
                                priority: 'Medium',
                                status: 'Pending',
                                dueDate: 'Dec 2026, 11:00'
                            }
                        });

                    });
                });
            });
            test.describe('Priority ID', () => {
                const priorityIdTestCases = [
                    { description: 'High priority', value: '1', expected: 'High' },
                    { description: 'Medium priority', value: '2', expected: 'Medium' },
                    { description: 'Low priority', value: '3', expected: 'Low' }
                ];
                priorityIdTestCases.forEach(({ description, value, expected }) => {
                    test(`Update priority ID to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page: page,
                            fieldEleID: 'Priority',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: 'ITAD',
                                priority: expected,
                                status: 'Pending',
                                dueDate: 'Dec 2026, 11:00'
                            }
                        });
                    });
                });
            });
            test.describe('Status ID', () => {
                const statusTestCases = [
                    { description: 'Overdue status', value: '1', expected: 'Overdue' },
                    { description: 'Pending status', value: '2', expected: 'Pending' },
                    { description: 'Completed status', value: '3', expected: 'Completed' }
                ];
                statusTestCases.forEach(({ description, value, expected }) => {
                    test(`Update status ID to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page: page,
                            fieldEleID: 'Status',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: 'ITAD',
                                priority: 'Medium',
                                status: expected,
                                dueDate: 'Dec 2026, 11:00'
                            }
                        });
                    });
                });
            });
            test.describe('Month', () => {
                const monthTestCases = [
                    // select minimum month (Jan)
                    { description: 'minimum value (January)', value: '2026-01-01', expected: 'Jan 2026, 11:00' },
                    // select maximum month (Dec)
                    { description: 'maximum value (December)', value: '2026-12-01', expected: 'Dec 2026, 11:00' }
                ];
                monthTestCases.forEach(({ description, value, expected }) => {
                    test(`Update month to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page: page,
                            fieldEleID: 'EndDate',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: 'ITAD',
                                priority: 'Medium',
                                status: 'Pending',
                                dueDate: expected
                            }
                        });
                    });
                });
            });
            test.describe('Year', () => {
                const yearTestCases = [
                    // select minimum 4 digits year (0001)
                    { description: 'minimum value (0001)', value: '0001-12-01', expected: 'Dec 0001, 11:00' },
                    // select maximum 4 digits year(9999)
                    { description: 'maximum value (9999)', value: '9999-12-01', expected: 'Dec 9999, 11:00' }
                ];
                yearTestCases.forEach(({ description, value, expected }) => {
                    test(`Update year to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page,
                            fieldEleID: 'EndDate',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: 'ITAD',
                                priority: 'Medium',
                                status: 'Pending',
                                dueDate: expected
                            }
                        });
                    });
                });
            });
            test.describe('Hour', () => {
                const hourTestCases = [
                    // select minimum hour (12:00 AM)
                    { description: 'minimum value (00:00)', value: '00:00', expected: 'Dec 2026, 00:00' },
                    // select maximum hour (11:59 PM)
                    { description: 'maximum value (23:59)', value: '23:59', expected: 'Dec 2026, 23:59' },
                ];
                hourTestCases.forEach(({ description, value, expected }) => {
                    test(`Update hour to ${description}`, async ({ page }) => {
                        await testUpdateTaskEdgeCase({
                            page,
                            fieldEleID: 'EndTime',
                            value: value,
                            expectedTask: {
                                name: 'ITAD Project Part 1',
                                category: 'ITAD',
                                priority: 'Medium',
                                status: 'Pending',
                                dueDate: expected
                            }
                        });
                    });
                });
            });

        });
        test.describe('Error Handling and Exceptions Validations', () => {
            test('Display error when server returns 500 during update', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();

                await page.route('**/tasks/t02', route =>
                    route.fulfill({
                        status: 500,
                        json: { message: 'Error: Server is not responding.' }
                    })
                );
                const newName = 'Updated Task'
                await page.locator('#editName').fill(newName);

                const dialogPromise = dialogPrompt({ page, msg: 'Error: Server is not responding.' });

                await page.locator('button:has-text("Update Task")').click();
                await dialogPromise;
                await expect(page.locator('main')).toBeHidden();
                await expect(page.locator('#serverErrText')).toBeVisible();

                await expect(page.locator('#serverErrText')).toHaveText('Could not display data due to server error. Please contact your administrator.');
            });
            test('Display alert when task cannot be updated', async ({ page }) => {
                await page.goto(BASE_URL);
                const row = page.locator('#taskTableBody tr', { hasText: 'ITAD Project Part 1' });

                await row.locator('td:nth-child(7) > div > button:has(svg)').first().click();
                await page.locator('#editName').fill('Updated Task');

                // mock a response to test else statement in frontend js
                await page.route('**/tasks/t02', (route) =>
                    route.fulfill({
                        status: 200,
                        json: { message: 'Task update failed!' }
                    })
                );

                const dialogPromise = page.waitForEvent('dialog');

                await page.locator('button:has-text("Update Task")').click();

                const dialog = await dialogPromise;

                expect(dialog.message()).toBe('Unable to update task!');
                await dialog.accept();
                await expect(page.locator('#edit-modal-overlay')).toBeVisible();

            });
        });
    });

})

