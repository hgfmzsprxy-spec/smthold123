"use client";

import { Users } from "lucide-react";
import { useState } from "react";
import { Choice, Slider, Tint, Toggle } from "./GameMenuParts";
import styles from "./MenuShowcase.module.css";

const PARTS = { toggle: Toggle, slider: Slider, choice: Choice, tint: Tint };

function Card({ title, items, menu }) {
  const shown = items.filter(({ when }) => !when || when(menu.values));
  return (
    <section className={styles.card}>
      <h4>{title}</h4>
      <div>
        {shown.map((item, index) => {
          if (item.type === "own") return <item.Part key={index} {...item.props} menu={menu} />;
          const { type, start: _start, when: _when, ...props } = item;
          const Part = PARTS[type];
          return <Part key={item.id} {...props} menu={menu} />;
        })}
      </div>
    </section>
  );
}

/** A working copy of the menu. What is changed here changes nothing but this page. */
export default function GameMenu({ game, values, setValues, onUnload }) {
  const { pages, start, build } = game;
  const [pageIndex, setPageIndex] = useState(0);
  const [tabIndex, setTabIndex] = useState(0);
  const [sessionStart, setSessionStart] = useState(0);
  const [configs, setConfigs] = useState([{ name: "default", values: start }]);
  const [configName, setConfigName] = useState("default");
  const [set] = useState(() => (id, value) => setValues((current) => ({ ...current, [id]: value })));
  const menu = {
    values, setValues, set, sessionStart, setSessionStart, configs, setConfigs, configName, setConfigName, unload: onUnload,
  };
  const page = pages[pageIndex];
  const tab = page.tabs[tabIndex];

  return (
    <div className={styles.menu}>
      <header data-drag>
        <strong>
          <img src="/images/phantom.png" alt="" draggable={false} />
          phantom-cheats<sup>.com</sup>
        </strong>
        {page.tabs.map(({ name, icon: Icon }, index) => (
          <button key={name} type="button" aria-pressed={index === tabIndex} onClick={() => setTabIndex(index)}>
            <Icon aria-hidden="true" />
            {name}
          </button>
        ))}
        {build ? <small>{build}</small> : null}
      </header>

      <nav aria-label="Menu pages">
        {[...new Set(pages.map(({ group }) => group))].map((group) => (
          <div key={group}>
            <h4>{group}</h4>
            {pages.map(({ name, icon: Icon, ...rest }, index) =>
              rest.group === group ? (
                <button
                  key={name}
                  type="button"
                  aria-current={index === pageIndex ? "page" : undefined}
                  onClick={() => {
                    setPageIndex(index);
                    setTabIndex(0);
                  }}
                >
                  <Icon aria-hidden="true" />
                  {name}
                </button>
              ) : null
            )}
          </div>
        ))}
      </nav>

      <div className={styles.pageFrame}>
        <div className={styles.page} key={`${page.name} ${tab.name}`} data-wide={tab.wide || undefined}>
          {tab.notice ? (
            <p className={styles.notice}>
              <Users aria-hidden="true" />
              {tab.notice}
            </p>
          ) : null}
          {tab.columns.map((cards, index) => (
            <div key={index}>
              {cards.map((props) => (
                <Card key={props.title} {...props} menu={menu} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
