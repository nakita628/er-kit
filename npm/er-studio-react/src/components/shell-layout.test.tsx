import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import { ShellLayout } from "./shell-layout.js";

function noop() {
  return undefined;
}

function shell(narrow: boolean, shown: boolean) {
  return renderToStaticMarkup(
    <ShellLayout
      narrow={narrow}
      shown={shown}
      onShow={noop}
      onHide={noop}
      sidebar={<aside>pages</aside>}
      bar={<strong>User</strong>}
    >
      <main>fields</main>
    </ShellLayout>,
  );
}

describe("ShellLayout", () => {
  test("stands the sidebar beside the page on a wide screen, with no bar over it", () => {
    const html = shell(false, true);
    expect([
      html.includes("<aside>pages</aside>"),
      html.includes("Show the sidebar"),
      html.includes("Close the sidebar"),
    ]).toStrictEqual([true, false, false]);
  });

  test("leaves a folded sidebar out, and puts the button that brings it back in a bar", () => {
    const html = shell(false, false);
    expect([
      html.includes("<aside>"),
      html.includes("Show the sidebar"),
      html.includes("<strong>User</strong>"),
    ]).toStrictEqual([false, true, true]);
  });

  test("keeps a shut drawer out of reach, off the screen", () => {
    const html = shell(true, false);
    expect([
      html.includes("-translate-x-full"),
      /inert=""/u.test(html),
      html.includes("Close the sidebar"),
      html.includes("Show the sidebar"),
    ]).toStrictEqual([true, true, false, true]);
  });

  test("opens the drawer over the page, with the page behind it to press shut", () => {
    const html = shell(true, true);
    expect([
      html.includes("translate-x-0"),
      /inert=""/u.test(html),
      html.includes("Close the sidebar"),
    ]).toStrictEqual([true, false, true]);
  });
});
