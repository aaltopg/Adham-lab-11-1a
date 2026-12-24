export type AppNavigationRoute<Screen extends string, Stage extends string> = {
  screen: Screen;
  welcomeStage: Stage;
};

function sameRoute<Screen extends string, Stage extends string>(
  left: AppNavigationRoute<Screen, Stage>,
  right: AppNavigationRoute<Screen, Stage>,
) {
  return left.screen === right.screen && left.welcomeStage === right.welcomeStage;
}

function isTransientBirthday<Screen extends string, Stage extends string>(
  route: AppNavigationRoute<Screen, Stage>,
) {
  return route.screen === "intro" && route.welcomeStage === "birthday";
}

export class AppBackStack<Screen extends string, Stage extends string> {
  private current: AppNavigationRoute<Screen, Stage>;
  private readonly previous: AppNavigationRoute<Screen, Stage>[] = [];
  private transientParent: AppNavigationRoute<Screen, Stage> | null = null;

  constructor(initial: AppNavigationRoute<Screen, Stage>) {
    this.current = initial;
  }

  transition(next: AppNavigationRoute<Screen, Stage>) {
    if (sameRoute(this.current, next)) return;

    if (isTransientBirthday(next)) {
      this.transientParent = this.current;
      this.current = next;
      return;
    }

    if (isTransientBirthday(this.current)) {
      if (this.transientParent) this.previous.push(this.transientParent);
      this.transientParent = null;
    } else {
      this.previous.push(this.current);
    }

    this.current = next;
  }

  back(home: AppNavigationRoute<Screen, Stage>): AppNavigationRoute<Screen, Stage> | null {
    if (isTransientBirthday(this.current)) {
      const parent = this.transientParent ?? home;
      this.transientParent = null;
      this.current = parent;
      return parent;
    }

    const route = this.previous.pop();
    if (route) {
      this.current = route;
      return route;
    }

    if (!sameRoute(this.current, home)) {
      this.current = home;
      return home;
    }

    return null;
  }

  reset(route: AppNavigationRoute<Screen, Stage>) {
    this.current = route;
    this.previous.length = 0;
    this.transientParent = null;
  }
}
