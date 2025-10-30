const { Builder, By, until, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

jest.setTimeout(60000);

describe("Google News Tests - Robust", () => {
  let driver;

  beforeAll(async () => {
    const options = new chrome.Options()
      .addArguments("--window-size=1920,1080")
      .addArguments("--disable-blink-features=AutomationControlled")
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
    if (driver) await driver.quit();
  });

  const waitForCaptcha = async () => {
    try {
      const captchaPresent = await driver
        .findElements(By.id("captcha-form"))
        .then(elements => elements.length > 0);
      if (captchaPresent) {
        console.log("🚨 CAPTCHA detected. Please solve it manually.");
        await new Promise(resolve => {
          console.log("Press any key after solving CAPTCHA...");
          process.stdin.once("data", resolve);
        });
      }
    } catch (e) {}
  };

  test("should search news and verify News tab is visible", async () => {
    await driver.get("https://www.google.com");

    const searchBox = await driver.wait(
      until.elementLocated(By.name("q")),
      10000
    );
    await searchBox.sendKeys("technology", Key.RETURN);
    await waitForCaptcha();

    // ✅ More reliable: detect News tab via href containing tbm=nws
    const newsTab = await driver.wait(
      until.elementLocated(By.css('a[href*="tbm=nws"]')),
      15000
    );
    expect(await newsTab.isDisplayed()).toBe(true);
  });

  test("should click News tab and check URL and content", async () => {
    await driver.get("https://www.google.com");

    const searchBox = await driver.wait(
      until.elementLocated(By.name("q")),
      10000
    );
    await searchBox.sendKeys("technology", Key.RETURN);
    await waitForCaptcha();

    const newsTab = await driver.wait(
      until.elementLocated(By.css('a[href*="tbm=nws"]')),
      15000
    );
    await newsTab.click();

    // ✅ Wait until URL confirms News page
    await driver.wait(async () => {
      const url = await driver.getCurrentUrl();
      return url.includes("tbm=nws");
    }, 15000);

    // ✅ Try multiple selectors for different layouts
    const possibleSelectors = [
      "div.dbsr",        // classic layout
      "g-card",          // card layout
      "a.WlydOe",        // headline links
      "div[jsname]"      // fallback
    ];

    let newsElements = [];
    for (let selector of possibleSelectors) {
      newsElements = await driver.findElements(By.css(selector));
      if (newsElements.length > 0) break;
    }

    if (newsElements.length === 0) {
      console.error("❌ No news results found with any selector");
      throw new Error("No news results found");
    }

    console.log(`✅ Found ${newsElements.length} news result elements`);
    expect(newsElements.length).toBeGreaterThan(0);
  });
});
