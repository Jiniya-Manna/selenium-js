const { Builder, By, until, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

jest.setTimeout(300000); // 5 min max

describe("YouTube Extra Functional Tests", () => {
  let driver;

  beforeAll(async () => {
    const options = new chrome.Options()
      .addArguments("--window-size=1920,1080")
      .addArguments("--mute-audio")
      .addArguments("--disable-notifications")
      .addArguments("--disable-popup-blocking");
    driver = await new Builder()
      .forBrowser("chrome")
      .setChromeOptions(options)
      .build();
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  const acceptCookiesIfPresent = async () => {
    const buttons = await driver.findElements(
      By.xpath("//button[contains(., 'Accept all') or contains(., 'I agree')]")
    );
    if (buttons.length) {
      await buttons[0].click();
      await driver.sleep(2000);
    }
  };

  test("Search a channel and open its About tab", async () => {
    await driver.get("https://www.youtube.com");
    await acceptCookiesIfPresent();

    const searchBox = await driver.wait(
      until.elementLocated(By.name("search_query")),
      20000
    );
    await searchBox.sendKeys("Google Developers", Key.RETURN);

    // Wait for results
    const channel = await driver.wait(
      until.elementLocated(By.xpath("//a[contains(@href, '/@GoogleDevelopers')]")),
      25000
    );
    await driver.executeScript("arguments[0].click();", channel);

    // Wait for tabs to appear and click About (sometimes needs scroll)
    await driver.sleep(3000);
    await driver.executeScript("window.scrollTo(0, document.body.scrollHeight / 3)");

    const aboutTab = await driver.wait(
      until.elementLocated(
        By.xpath("//div[contains(text(),'About') or contains(text(),'about')]")
      ),
      25000
    );
    await driver.executeScript("arguments[0].click();", aboutTab);

    const aboutContent = await driver.wait(
      until.elementLocated(By.css("ytd-channel-about-metadata-renderer, #description-container")),
      20000
    );
    const text = await aboutContent.getText();

    console.log("📜 Channel About Info:", text.substring(0, 200) + "...");
    expect(text.length).toBeGreaterThan(50);
  });

  test("Open Trending page and verify videos are visible", async () => {
    await driver.get("https://www.youtube.com/feed/trending");
    await acceptCookiesIfPresent();

    // Scroll to trigger lazy loading
    await driver.sleep(3000);
    await driver.executeScript("window.scrollBy(0, 1000)");
    await driver.sleep(2000);

    const videoCards = await driver.wait(
      until.elementsLocated(By.css("ytd-video-renderer,ytd-rich-item-renderer")),
      20000
    );

    console.log(`🔥 Trending videos count: ${videoCards.length}`);
    expect(videoCards.length).toBeGreaterThan(3);
  });

  test("Open a video and verify like & share buttons exist", async () => {
    await driver.get("https://www.youtube.com/results?search_query=selenium+testing");
    await acceptCookiesIfPresent();

    const firstVideo = await driver.wait(
      until.elementLocated(By.css("ytd-video-renderer a#video-title")),
      25000
    );
    await driver.executeScript("arguments[0].scrollIntoView(true);", firstVideo);
    await driver.sleep(1000);
    await driver.executeScript("arguments[0].click();", firstVideo);

    // Wait for page to load and buttons to appear
    const likeButton = await driver.wait(
      until.elementLocated(By.css("button[aria-label*='like'], yt-icon-button[aria-label*='like']")),
      25000
    );
    const shareButton = await driver.wait(
      until.elementLocated(By.css("button[aria-label*='share'], yt-icon-button[aria-label*='share']")),
      25000
    );

    console.log("👍 Like & 🔗 Share buttons found");
    expect(likeButton).toBeDefined();
    expect(shareButton).toBeDefined();
  });

  test("Play video and verify playback progresses", async () => {
    const video = await driver.wait(until.elementLocated(By.css("video")), 20000);
    await driver.executeScript("arguments[0].muted = true; arguments[0].play();", video);

    const startTime = await driver.executeScript("return document.querySelector('video').currentTime");
    await driver.sleep(3000);
    const endTime = await driver.executeScript("return document.querySelector('video').currentTime");

    console.log(`⏱ Playback progress: ${startTime} -> ${endTime}`);
    expect(endTime).toBeGreaterThan(startTime);
  });

  test("Verify YouTube logo navigates back to home", async () => {
    const logo = await driver.wait(until.elementLocated(By.css("a#logo")), 15000);
    await driver.executeScript("arguments[0].click();", logo);

    await driver.wait(until.urlContains("youtube.com"), 15000);
    const currentUrl = await driver.getCurrentUrl();

    console.log(`🏠 Navigated back to: ${currentUrl}`);
    expect(currentUrl).toContain("youtube.com");
  });
});
