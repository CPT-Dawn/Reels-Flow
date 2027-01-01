import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { startLifecycle } from '@/lifecycle/lifecycle';
import { createSettingsStore } from '@/settings/settings';
import { createWhatsNew } from '@/lifecycle/whats-new';

const WELCOME = 'https://reelsflow.cptdawn.dev/welcome';

/** The pages the browser has opened in new tabs. */
async function openedPages() {
  const tabs = await fakeBrowser.tabs.query({});
  return tabs.flatMap((tab) => (tab.url ? [tab.url] : []));
}

// WXT's fake browser leaves the uninstall URL unimplemented; remember it here.
let uninstallUrl: string | undefined;

beforeEach(() => {
  fakeBrowser.reset();
  uninstallUrl = undefined;
  fakeBrowser.runtime.setUninstallURL = async (url?: string) => {
    uninstallUrl = url;
  };
  startLifecycle();
});

describe('uninstall', () => {
  it('opens the Goodbye Page', () => {
    expect(uninstallUrl).toBe('https://reelsflow.cptdawn.dev/goodbye');
  });
});

describe('fresh install', () => {
  it('opens the Welcome Page once', async () => {
    await fakeBrowser.runtime.onInstalled.trigger({ reason: 'install' });

    expect(await openedPages()).toEqual([WELCOME]);
  });
});

describe('upgrade from 2.x', () => {
  beforeEach(async () => {
    // What Reels Flow 2.x kept: both off unless the viewer turned them on.
    await fakeBrowser.storage.sync.set({ autoReelsStart: false, injectReelsButton: true });
  });

  const upgrade = () =>
    fakeBrowser.runtime.onInstalled.trigger({ reason: 'update', previousVersion: '2.1.0' });

  it('forgets the 2.x settings', async () => {
    await upgrade();

    expect(await fakeBrowser.storage.sync.get(['autoReelsStart', 'injectReelsButton'])).toEqual({});
  });

  it('starts the viewer on the v3 defaults, like a new install, when no v3 settings are saved yet', async () => {
    await upgrade();

    expect(await fakeBrowser.storage.sync.get()).toEqual({
      autoScroll: true,
      reelControlShown: true,
      speedOn: false,
      preferredSpeed: 1.5,
      shortcuts: {
        toggleAutoScroll: 'a',
        toggleSpeed: 's',
      },
      sessionLimit: { kind: 'off' },
    });
  });

  it('opens the Welcome Page once', async () => {
    await upgrade();

    expect(await openedPages()).toEqual([WELCOME]);
  });

  describe('on a device whose synced settings another device already upgraded', () => {
    beforeEach(async () => {
      // The viewer upgraded elsewhere first and changed a couple of settings.
      await fakeBrowser.storage.sync.set({ autoScroll: false, preferredSpeed: 2 });
    });

    it('keeps the settings the viewer chose', async () => {
      await upgrade();

      expect(await createSettingsStore().get()).toMatchObject({ autoScroll: false, preferredSpeed: 2 });
      expect(await fakeBrowser.storage.sync.get()).toEqual({ autoScroll: false, preferredSpeed: 2 });
    });

    it('still opens the Welcome Page once', async () => {
      await upgrade();

      expect(await openedPages()).toEqual([WELCOME]);
    });
  });
});

describe('later update', () => {
  const update = () =>
    fakeBrowser.runtime.onInstalled.trigger({ reason: 'update', previousVersion: '3.0.0' });

  it('opens nothing', async () => {
    await update();

    expect(await openedPages()).toEqual([]);
  });

  it("marks What's new unread for the Popup", async () => {
    const whatsNew = createWhatsNew();
    expect(await whatsNew.isUnread()).toBe(false);

    await update();

    expect(await whatsNew.isUnread()).toBe(true);
  });

  it("keeps the viewer's settings", async () => {
    await createSettingsStore().set({ autoScroll: false, preferredSpeed: 2 });

    await update();

    expect(await createSettingsStore().get()).toMatchObject({ autoScroll: false, preferredSpeed: 2 });
  });
});

// Say 3.10.0 was the last release with news, and 3.10.1 only updated libraries.
vi.mock('@/lifecycle/news-version', () => ({ NEWS_VERSION: '3.10.0' }));

describe("the What's new dot", () => {
  const unreadAfterUpdateFrom = async (previousVersion: string) => {
    await fakeBrowser.runtime.onInstalled.trigger({ reason: 'update', previousVersion });
    return createWhatsNew().isUnread();
  };

  it.each(['3.9.2', '3.0.0'])('lights for a viewer coming from %s, who has not had the news', async (previousVersion) => {
    expect(await unreadAfterUpdateFrom(previousVersion)).toBe(true);
  });

  it.each(['3.10.0', '3.10.1'])('stays off for a viewer coming from %s, who has', async (previousVersion) => {
    expect(await unreadAfterUpdateFrom(previousVersion)).toBe(false);
  });

  it('stays lit through an update without news until the viewer opens it', async () => {
    await unreadAfterUpdateFrom('3.9.2');

    expect(await unreadAfterUpdateFrom('3.10.0')).toBe(true);
  });
});
