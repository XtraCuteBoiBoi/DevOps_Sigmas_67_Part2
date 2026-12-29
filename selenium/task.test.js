const { Builder, By, until } = require('selenium-webdriver');
const assert = require("assert");

// steps:
// 1. launcher browser
// 2. navigate to application using .get()
// 3. actions to do for selenium to test
// 4. close browser

describe('Task Manager - Selenium Tests', () => {
    let driver;

    beforeAll(async () => {
        driver = await new Builder().forBrowser("chrome").build();
        await driver.get('http://localhost:5050')
    })
    afterAll(async () => await driver.quit())

    describe('Positive Cases:', () => {
        test('Should display task table', async () => {
            const table = await driver.findElement(
                By.id('taskTableBody')
            );

            expect(await table.isDisplayed()).toBe(true);
        });
    })

});