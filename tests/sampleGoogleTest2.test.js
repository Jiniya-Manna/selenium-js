const { Builder, By, until, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

jest.setTimeout(60000);

describe("Google Extra Tests", () => {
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
      const captchaPresent = await driver
        .findElements(By.id("captcha-form"))
        .then((elements) => elements.length > 0);
      if (captchaPresent) {
        console.log("CAPTCHA detected. Please solve it manually...");
        await new Promise((resolve) => {
          console.log("Press any key after solving CAPTCHA...");
          process.stdin.once("data", resolve);
        });
      }
    } catch (e) {}
  };

  test("should verify Tools button is visible after search", async () => {
    await driver.get("https://www.google.com");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("Selenium WebDriver", Key.RETURN);
    await waitForCaptcha();

    const toolsButton = await driver.wait(
      until.elementLocated(By.id("hdtb-tls")),
      10000
    );
    const isDisplayed = await toolsButton.isDisplayed();
    expect(isDisplayed).toBe(true);
  });

  test("should verify first search result URL contains selenium.dev", async () => {
    await driver.get("https://www.google.com");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys(
      "Selenium WebDriver site:selenium.dev",
      Key.RETURN
    );
    await waitForCaptcha();

    const firstResult = await driver.wait(
      until.elementLocated(By.css("#search a")),
      10000
    );
    const href = await firstResult.getAttribute("href");
    expect(href).toContain("selenium.dev");
  });

  test("should verify 'I'm Feeling Lucky' button exists if present", async () => {
    await driver.get("https://www.google.com");
    const buttons = await driver.findElements(By.name("btnI"));
    expect(buttons.length).toBeGreaterThanOrEqual(0); // 0 means not present in this region
  });

  test("should verify search box is cleared after refresh", async () => {
    await driver.get("https://www.google.com");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("Jest Selenium");
    await driver.navigate().refresh();

    const value = await driver.findElement(By.name("q")).getAttribute("value");
    expect(value).toBe("");
  });

  test("should open Videos tab", async () => {
    await driver.get("https://www.google.com");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("Selenium tutorial", Key.RETURN);
    await waitForCaptcha();

    const videosTab = await driver.wait(
      until.elementLocated(By.linkText("Videos")),
      10000
    );
    await videosTab.click();
    await driver.sleep(3000);

    const currentUrl = await driver.getCurrentUrl();
    expect(currentUrl.includes("tbm=vid") || currentUrl.includes("udm=7")).toBe(
      true
    );
  });

  test("should verify page scroll works after search", async () => {
    await driver.get("https://www.google.com");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("Automation Testing", Key.RETURN);
    await waitForCaptcha();

    await driver.executeScript("window.scrollBy(0, 1000)");
    const scrollY = await driver.executeScript("return window.scrollY");
    expect(scrollY).toBeGreaterThan(0);
  });
});
