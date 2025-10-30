const { Builder, By, until, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

// Set a higher timeout for all tests
jest.setTimeout(60000); // 60 seconds

describe("Google Search Tests", () => {
  let driver;

  beforeAll(async () => {
    const options = new chrome.Options()
      .addArguments("--disable-blink-features=AutomationControlled")
      .addArguments("--window-size=1920,1080")
      .addArguments("--disable-extensions")
      .addArguments("--no-sandbox")
      .addArguments("--disable-dev-shm-usage")
      .addArguments("--disable-gpu");

    driver = await new Builder()
      .forBrowser("chrome")
      .setChromeOptions(options)
      .build();
  });

  afterAll(async () => {
    if (driver) {
      await driver.quit();
    }
  });

  const waitForCaptcha = async () => {
    try {
      // Check if CAPTCHA is present
      const captchaPresent = await driver
        .findElements(By.id("captcha-form"))
        .then((elements) => elements.length > 0);
      if (captchaPresent) {
        console.log("CAPTCHA detected. Please solve it manually...");
        await new Promise((resolve) => {
          console.log(
            "Waiting for CAPTCHA to be solved. Press any key to continue..."
          );j
          process.stdin.once("data", resolve);
        });
      }
    } catch (e) {
      // No CAPTCHA found, continue
    }
  };

  test("should open Google homepage", async () => {
    await driver.get("https://www.google.com");
    const title = await driver.getTitle();
    expect(title).toContain("Google");
  });

  test("should verify Google logo is displayed", async () => {
    await driver.get("https://www.google.com");

    // Handle consent popup if it appears (region dependent)
    const agreeButtons = await driver.findElements(
      By.css('button, div[role="button"]')
    );
    for (let btn of agreeButtons) {
      const txt = (await btn.getText()).toLowerCase();
      if (
        txt.includes("accept") ||
        txt.includes("agree") ||
        txt.includes("consent")
      ) {
        await btn.click();
        await driver.sleep(1000);
        break;
      }
    }

    // ✅ More robust selector: Google logo may be img, svg, or div with aria-label
    const logo = await driver.wait(
      until.elementLocated(
        By.css(
          'img[alt="Google"], svg[aria-label="Google"], div[aria-label="Google"]'
        )
      ),
      10000
    );

    const isDisplayed = await logo.isDisplayed();
    expect(isDisplayed).toBe(true);
  });

  test("should show search suggestions when typing", async () => {
    await driver.get("https://www.google.com");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("jest");

    const suggestions = await driver.wait(
      until.elementsLocated(By.css('ul[role="listbox"] li')),
      5000
    );
    expect(suggestions.length).toBeGreaterThan(0);
  });

  test("should search for Selenium with JavaScript", async () => {
    await driver.get("https://www.google.com");

    // Wait for search box and perform search
    const searchBox = await driver.wait(
      until.elementLocated(By.name("q")),
      10000
    );
    await searchBox.sendKeys("Selenium with JavaScript");
    await searchBox.submit();

    // Check for CAPTCHA after search
    await waitForCaptcha();

    // Continue with the test
    await driver.wait(until.titleContains("Selenium"), 15000);
    const title = await driver.getTitle();
    expect(title.toLowerCase()).toContain("selenium");
  });

test(
  "should click first search result and verify page title",
  async () => {
    await driver.get("https://www.google.com");

    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("Selenium with JavaScript", Key.RETURN);

    // Wait for first search result
    const firstResult = await driver.wait(
      until.elementLocated(By.css("h3")),
      20000
    );

    await firstResult.click();

    // Handle possible CAPTCHA after clicking
    await waitForCaptcha();

    // Wait for new page to load
    await driver.wait(async () => {
      const newTitle = await driver.getTitle();
      return newTitle && newTitle.length > 0 && !newTitle.toLowerCase().includes("google");
    }, 20000);

    const newTitle = await driver.getTitle();
    console.log("Page title after click:", newTitle);
    expect(newTitle.length).toBeGreaterThan(0);
  },
  90000 // ← ⏳ specific test timeout (90s)
);


  test("should check Images tab is visible", async () => {
    await driver.get("https://www.google.com");
    const imagesTab = await driver.findElement(By.linkText("Images"));
    const isDisplayed = await imagesTab.isDisplayed();
    expect(isDisplayed).toBe(true);
  });

  const { Builder, By, until, Key } = require("selenium-webdriver");

  test("should verify multiple search results contain keyword", async () => {
    await driver.get("https://www.google.com");

    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("Jest Selenium", Key.RETURN);

    const results = await driver.wait(
      until.elementsLocated(By.css("h3")),
      10000
    );

    // ✅ Get the top 3 search result titles
    const top3 = results.slice(0, 3);
    const texts = await Promise.all(top3.map((r) => r.getText()));

    // ✅ Check if at least one title has the keyword
    const hasKeyword = texts.some(
      (t) =>
        t.toLowerCase().includes("jest") || t.toLowerCase().includes("selenium")
    );

    console.log("Top 3 search titles:", texts);

    if (!hasKeyword) {
      console.error(
        "❌ None of the top 3 results contained 'jest' or 'selenium'"
      );
    }

    expect(hasKeyword).toBe(true);
  });
});
