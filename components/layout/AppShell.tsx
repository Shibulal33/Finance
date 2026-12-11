import { Fab } from "./Fab";
import { NavMenu } from "./NavMenu";
import styles from "./shell.module.css";

export function AppShell({
  user,
  children,
}: {
  user: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#content">Skip to content</a>
      <main id="content" className={styles.main}>{children}</main>
      <div className={styles.dock}>
        <NavMenu user={user} />
        <Fab />
      </div>
    </div>
  );
}
