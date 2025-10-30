const { Builder, By, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

jest.setTimeout(180000);

describe("Google Images Tests - Fully Reliable", () => {
  let driver;

  beforeAll(async () => {
    driver = await new Builder()
      .forBrowser("chrome")
      .setChromeOptions(
        new chrome.Options()
          .addArguments("--window-size=1920,1080")
          .addArguments("--disable-blink-features=AutomationControlled")
      )
      .build();
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  const waitForCaptcha = async () => {
    const captchaPresent = await driver.findElements(By.id("captcha-form"));
    if (captchaPresent.length) {
      console.log("CAPTCHA detected! Solve manually...");
      await new Promise((resolve) => {
        process.stdin.once("data", resolve);
      });
    }
  };

  const getLoadedImages = async () => {
    const images = await driver.findElements(By.css("img"));
    const loaded = [];
    for (const img of images) {
      const loadedWidth = await driver.executeScript(
        "return arguments[0].naturalWidth;",
        img
      );
      if (loadedWidth > 0) loaded.push(img);
    }
    return loaded;
  };

  test("search images and verify at least one is visible", async () => {
    await driver.get("https://www.google.com/imghp");
    const searchBox = await driver.findElement(By.name("q"));
    await searchBox.sendKeys("puppies", Key.RETURN);

    await waitForCaptcha();

    const visibleImages = await driver.wait(async () => {
      const imgs = await getLoadedImages();
      return imgs.length > 0 ? imgs : false;
    }, 20000);

    expect(visibleImages.length).toBeGreaterThan(0);
  });

  test("verify first thumbnail has real image src", async () => {
    const thumbnails = await driver.wait(async () => {
      const imgs = await driver.findElements(By.css("img"));
      return imgs.length > 0 ? imgs : false;
    }, 15000);

    let validThumbnail = null;
    for (const img of thumbnails) {
      const src = await img.getAttribute("src");
      const width = await driver.executeScript(
        "return arguments[0].naturalWidth;",
        img
      );
      if (src && src.startsWith("http") && width > 0) {
        validThumbnail = img;
        break;
      }
    }

    if (!validThumbnail) throw new Error("No valid thumbnail loaded");

    const src = await validThumbnail.getAttribute("src");
    expect(src.startsWith("http")).toBe(true);
  });

  test("verify at least one alt text contains keyword", async () => {
    await driver.executeScript("window.scrollBy(0,2000)");
    await driver.sleep(1500);

    const images = await driver.findElements(By.css("img[alt]"));
    const altTexts = await Promise.all(
      images.slice(0, 50).map((i) => i.getAttribute("alt"))
    );
    const meaningfulAlts = altTexts.filter((t) => t && t.trim() !== "");
    const hasKeyword = meaningfulAlts.some((t) =>
      t.toLowerCase().includes("puppies")
    );

    console.log("Alt texts found:", meaningfulAlts);
    expect(hasKeyword).toBe(true);
  });

  test("scroll down and load more images", async () => {
    await driver.executeScript("window.scrollBy(0,3000)");
    await driver.sleep(2000);

    const loadedImages = await getLoadedImages();
    expect(loadedImages.length).toBeGreaterThan(10);
  });
});
