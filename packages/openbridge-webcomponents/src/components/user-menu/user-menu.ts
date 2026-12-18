import {LitElement, TemplateResult, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {customElement} from '../../decorator.js';
import componentStyle from './user-menu.css?inline';
import '../text-input-field/text-input-field.js';
import '../button/button.js';
import '../user-button/user-button.js';
import '../progress-bar/progress-bar.js';
import '../navigation-item/navigation-item.js';
import '../../icons/icon-calendar-google.js';
import '../../icons/icon-log-open.js';
import '../../icons/icon-settings-iec.js';
import '../../icons/icon-user.js';
import {
  HTMLInputTypeAttribute,
  ObcTextInputFieldTextAlign,
} from '../text-input-field/text-input-field.js';
import {ButtonVariant} from '../button/button.js';
import {
  ProgressBarMode,
  ProgressBarType,
} from '../progress-bar/progress-bar.js';
import {Size, StyleType, Variant} from '../user-button/user-button.js';
import {localized, msg} from '@lit/localize';
import {stopPropagation} from '../../internal/events.js';
import {PopoverController} from '../../internal/popover-controller.js';

export enum ObcUserMenuType {
  signIn = 'sign-in',
  userSignIn = 'user-sign-in',
  loadingSignIn = 'loading-sign-in',
  signedIn = 'signed-in',
}

export enum ObcUserMenuSize {
  regular = 'regular',
  small = 'small',
}

export type ObcUserMenuUser = {
  initials: string;
  label: string;
  role?: string;
};

export type ObcUserMenuRecentUserClickEvent = CustomEvent<ObcUserMenuUser>;

export type ObcUserMenuSignedInAction = {
  id: string;
  label: string;
};

/**
 * `<obc-user-menu>` – A user menu component with sign-in and signed-in layouts.
 *
 * Provides multiple layouts for authentication and account access states, including
 * sign-in forms, user-specific sign-in, loading states, and signed-in navigation.
 *
 * ### Features
 * - **Multiple States:** Supports sign-in, user sign-in, loading, and signed-in layouts.
 * - **Size Options:** Regular and small sizes for compact layouts.
 * - **Recent Users:** Optional "Recently signed in" section for quick access.
 * - **Navigation Actions:** Signed-in state lists the actions it is given.
 *
 * ### Variants
 * - `type`: `sign-in`, `user-sign-in`, `loading-sign-in`, `signed-in`
 * - `size`: `regular`, `small`
 *
 * ### Usage Guidelines
 * Use `obc-user-menu` in authentication or account panels where quick access to
 * sign-in, profile, or account actions is needed. The `user-sign-in` type is
 * best for fast re-auth flows; `loading-sign-in` is for pending auth states.
 *
 * ### Properties and Configuration
 * - `type` (`ObcUserMenuType`): Controls the layout state. Defaults to `sign-in`.
 * - `size` (`ObcUserMenuSize`): Controls the overall size. Defaults to `regular`.
 * - `hasRecentlySignedIn` (`boolean`): Toggles the recent users section.
 *   Defaults to `false`.
 * - `showUsername` (`boolean`): Toggles the username field. Defaults to `true`.
 * - `showPassword` (`boolean`): Toggles the password field. Defaults to `true`.
 * - `username` (`string`): Current username value for sign-in layouts.
 * - `password` (`string`): Current password value for sign-in layouts.
 * - `usernameError` (`string`): Error message for the username field.
 * - `passwordError` (`string`): Error message for the password field.
 * - `userInitials` (`string`): Initials for the primary user profile.
 * - `userLabel` (`string`): Label for the primary user profile.
 * - `userRole` (`string`): Role shown under the primary user's label. Omit it
 *   to show no role; only the regular size draws one.
 * - `recentUsers` (`ObcUserMenuUser[]`): List of recent users shown in the
 *   "Recently signed in" section. Empty renders no section. Each user may
 *   carry its own `role`.
 * - `showUseAnotherAccount` (`boolean`): Toggles the "Use another account"
 *   button in the `user-sign-in` layouts, both sizes. Defaults to `true`.
 * - `signedInActions` (`ObcUserMenuSignedInAction[]`): Actions shown in the
 *   signed-in navigation list. Empty renders no actions.
 * - `primaryActionId` (`string`): Id of the action promoted to a button in the
 *   small signed-in layout.
 *
 * ### Events
 * - `sign-in-click` – Fired when a sign-in button is clicked.
 * - `sign-out-click` – Fired when the sign-out button is clicked.
 * - `use-another-account-click` – Fired when the "Use another account" button
 *   is clicked. The menu does not change its own type; set it to `sign-in` in
 *   the handler to show the full form.
 * - `signed-in-action-click` – Fired when a signed-in action is clicked.
 * - `recent-user-click` – Fired when a recent user button is clicked.
 *
 * ### Slots
 * - `signed-in-action-icon-{id}`: Optional icon for a signed-in action. The
 *   `{id}` is the normalized action id.
 *
 * ### Example
 * ```html
 * <obc-user-menu
 *   type="user-sign-in"
 *   size="small"
 *   hasRecentlySignedIn="false"
 *   userInitials="JD"
 *   userLabel="John Doe"
 * ></obc-user-menu>
 * ```
 *
 * @property type - Controls the visual layout of the user menu.
 * @property size - Controls the overall size of the user menu.
 * @property hasRecentlySignedIn - Toggles the "Recently signed in" section visibility.
 * @availableWhen hasRecentlySignedIn type in [signIn, userSignIn]
 * @property username - Current username value for sign-in layouts.
 * @availableWhen username showUsername==true && type==signIn
 * @property password - Current password value for sign-in layouts.
 * @availableWhen password showPassword==true && type in [signIn, userSignIn]
 * @property usernameError - Error message for the username field.
 * @availableWhen usernameError type==signIn
 * @property passwordError - Error message for the password field.
 * @availableWhen passwordError type in [signIn, userSignIn]
 * @property userInitials - Initials for the primary user profile.
 * @availableWhen userInitials type!=signIn
 * @property userLabel - Label for the primary user profile.
 * @availableWhen userLabel type!=signIn
 * @property userRole - Role shown under the primary user's label; omit it to show no role.
 * @availableWhen userRole type!=signIn && size==regular
 * @property recentUsers - Recent users for the "Recently signed in" section.
 * @availableWhen recentUsers hasRecentlySignedIn==true
 * @property signedInActions - Actions shown in the signed-in navigation list.
 * @availableWhen signedInActions type==signedIn
 * @property showUsername - Controls the visibility of the username field.
 * @availableWhen showUsername type==signIn
 * @property showPassword - Controls the visibility of the password field.
 * @availableWhen showPassword type in [signIn, userSignIn]
 * @property primaryActionId - Id of the action promoted to a button in the small signed-in layout.
 * @availableWhen primaryActionId type==signedIn && size==small
 * @property showUseAnotherAccount - Controls the visibility of the "Use another account" button.
 * @availableWhen showUseAnotherAccount type==userSignIn
 * @property softDismiss - Lets the menu close itself on a click outside it, on `Escape`, or when another menu opens. The page is covered while the menu is open, so the closing click reaches nothing there; only the top bar's strip stays clickable, which is how its buttons switch or close menus in one click. Wire it with three bindings: set `softDismiss`, bind `open` to a flag you keep, and reset that flag on `close`. The button that opens the menu needs no wiring of its own: flip the flag from its click, or from the button event of `obc-top-bar` or `obc-integration-bar`. The user menu's *Soft Dismiss From A Bar Button* story shows that wiring, the brilliance menu's *Soft Dismiss* story the one for a button you hold yourself (`bindPopoverTrigger`), and the vue demo runs its top bar this way. Leave it off to show and hide the menu yourself.
 * @property open - Whether the menu is showing. Bind it to a flag you keep rather than toggling it from the menu's own value: when the menu closes itself, `open` is written back to `false` before the button's click reaches your handler, so `menu.open = !menu.open` gets out of step. Reset the flag on `close`.
 * @availableWhen open softDismiss==true
 * @slot signed-in-action-icon-<id> - Optional icon for a signed-in action, one per action; `<id>` is the normalized action id (shown in the `signed-in` type).
 * @fires {CustomEvent<{username?: string, password?: string}>} sign-in-click - Fired when a sign-in button is clicked.
 * @fires {CustomEvent<void>} sign-out-click - Fired when the sign-out button is clicked.
 * @fires {CustomEvent<void>} use-another-account-click - Fired when the "Use another account" button is clicked.
 * @fires {CustomEvent<{id: string, label: string}>} signed-in-action-click - Fired when a signed-in action is clicked.
 * @fires {ObcUserMenuRecentUserClickEvent} recent-user-click - Fired when a recent user button is clicked, carrying that user's entry.
 * @fires {CustomEvent<void>} close - Fired when the menu closed on its own, from a click outside, `Escape`, or another menu opening. `open` is already `false` by the time it arrives; reset the flag you bind to `open` here, or the next click on the button finds it still set and asks a closed menu to close.
 * @stable
 */
@customElement('obc-user-menu')
@localized()
export class ObcUserMenu extends LitElement {
  @property({type: Boolean}) softDismiss = false;

  @property({type: Boolean}) open = false;

  protected readonly softDismissController = new PopoverController(this);

  @property({type: String}) type: ObcUserMenuType = ObcUserMenuType.signIn;

  @property({type: String}) size: ObcUserMenuSize = ObcUserMenuSize.regular;

  @property({type: Boolean})
  hasRecentlySignedIn = false;

  @property({type: Boolean, attribute: false})
  showUsername = true;

  @property({type: String}) username = '';

  @property({type: Boolean, attribute: false})
  showPassword = true;

  @property({type: String}) password = '';

  @property({type: String}) usernameError = '';

  @property({type: String}) passwordError = '';

  @property({type: String}) userInitials?: string;

  @property({type: String}) userLabel?: string;

  @property({type: String}) userRole?: string;

  @property({type: Array, attribute: false})
  recentUsers: ObcUserMenuUser[] = [];

  @property({type: Array, attribute: false})
  signedInActions: ObcUserMenuSignedInAction[] = [];

  @property({type: String}) primaryActionId?: string;

  @property({type: Boolean, attribute: false})
  showUseAnotherAccount = true;

  private get showRecentUsers() {
    return this.hasRecentlySignedIn && this.recentUsers.length > 0;
  }

  private renderTextInput(
    placeholder: string,
    type: HTMLInputTypeAttribute = HTMLInputTypeAttribute.Text,
    value = '',
    onInput?: (event: Event) => void,
    errorText = ''
  ) {
    const isPassword = type === HTMLInputTypeAttribute.Password;
    return html`
      <obc-text-input-field
        .placeholder=${placeholder}
        .type=${type}
        .textAlign=${ObcTextInputFieldTextAlign.Left}
        .value=${value}
        .error=${Boolean(errorText)}
        .errorText=${errorText}
        .required=${true}
        .hasClearButton=${!isPassword}
        @input=${onInput}
        @change=${stopPropagation}
        @clear=${stopPropagation}
      >
      </obc-text-input-field>
    `;
  }

  private renderUserButtons(count: number, isLarge: boolean) {
    const size = isLarge ? Size.large : Size.regular;
    const users = this.recentUsers.slice(0, count);
    return html`
      <div
        class=${classMap({
          users: true,
          large: isLarge,
          single: users.length === 1,
        })}
      >
        ${users.map(
          (user) => html`
            <obc-user-button
              .variant=${Variant.initials}
              .styleType=${StyleType.normal}
              .size=${size}
              .initials=${user.initials}
              .label=${user.label}
              .sublabel=${isLarge ? user.role : undefined}
              @click=${() => this.handleRecentUserClick(user)}
            ></obc-user-button>
          `
        )}
      </div>
    `;
  }

  private renderUserProfile(
    layout: 'vertical' | 'horizontal',
    size: 'large' | 'regular'
  ) {
    if (!this.userInitials && !this.userLabel) {
      return nothing;
    }
    const userButtonSize = size === 'large' ? Size.large : Size.regular;
    const role = size === 'large' ? this.userRole : undefined;
    return html`
      <div
        class=${classMap({
          'user-profile': true,
          [layout]: true,
        })}
      >
        <obc-user-button
          class=${classMap({
            'user-avatar': true,
            [`size-${size}`]: true,
            'has-role': Boolean(role),
          })}
          .variant=${Variant.initials}
          .styleType=${StyleType.normal}
          .size=${userButtonSize}
          .initials=${this.userInitials ?? ''}
          .label=${this.userLabel ?? ''}
          .sublabel=${role}
        ></obc-user-button>
      </div>
    `;
  }

  private getSignedInActionIcon(actionId: string) {
    switch (actionId) {
      case 'calendar':
        return html`<obi-calendar-google></obi-calendar-google>`;
      case 'log':
        return html`<obi-log-open></obi-log-open>`;
      case 'preferences':
        return html`<obi-settings-iec></obi-settings-iec>`;
      case 'user-account':
        return html`<obi-user></obi-user>`;
      default:
        return nothing;
    }
  }

  private normalizeActionId(actionId: string) {
    return actionId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
  }

  private handleSignedInActionClick(action: ObcUserMenuSignedInAction) {
    this.dispatchEvent(
      new CustomEvent('signed-in-action-click', {
        detail: {id: action.id, label: action.label},
      })
    );
  }

  private handleRecentUserClick(user: ObcUserMenuUser) {
    this.dispatchEvent(
      new CustomEvent<ObcUserMenuUser>('recent-user-click', {
        detail: {...user},
      })
    );
  }

  private handleUsernameInput(event: Event) {
    const target = event.target as {value?: string};
    this.username = target.value ?? '';
    if (this.username) {
      this.usernameError = '';
    }
  }

  private handlePasswordInput(event: Event) {
    const target = event.target as {value?: string};
    this.password = target.value ?? '';
    if (this.password) {
      this.passwordError = '';
    }
  }

  private validateSignIn() {
    let valid = true;
    const needsUsername =
      this.type === ObcUserMenuType.signIn && this.showUsername;
    const needsPassword = this.showPassword;

    if (needsUsername && !this.username) {
      this.usernameError = msg('Username is required');
      valid = false;
    }

    if (needsPassword && !this.password) {
      this.passwordError = msg('Password is required');
      valid = false;
    }

    return valid;
  }

  private handleSignInClick() {
    if (!this.validateSignIn()) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent('sign-in-click', {
        detail: {
          username: this.showUsername ? this.username : undefined,
          password: this.showPassword ? this.password : undefined,
        },
      })
    );
  }

  private handleSignOutClick() {
    this.dispatchEvent(new CustomEvent('sign-out-click'));
  }

  private handleUseAnotherAccountClick() {
    this.dispatchEvent(new CustomEvent('use-another-account-click'));
  }

  private renderSignIn() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('Sign in')}</h3>
      </div>
      <div
        class=${classMap({
          'login-container': true,
          'signin-only': !this.showRecentUsers,
        })}
      >
        ${
          this.showUsername
            ? this.renderTextInput(
                msg('Username'),
                HTMLInputTypeAttribute.Text,
                this.username,
                this.handleUsernameInput.bind(this),
                this.usernameError
              )
            : nothing
        }
        ${
          this.showPassword
            ? this.renderTextInput(
                msg('Password'),
                HTMLInputTypeAttribute.Password,
                this.password,
                this.handlePasswordInput.bind(this),
                this.passwordError
              )
            : nothing
        }
        <obc-button
          variant=${ButtonVariant.raised}
          fullWidth
          @click=${this.handleSignInClick}
        >
          ${msg('Sign in')}
        </obc-button>
      </div>
      ${
        this.showRecentUsers
          ? html`
              <div class="recent-container">
                <div class="title-container">
                  <div class="subtitle">${msg('Recently signed in')}</div>
                </div>
                <div class="actions-container">
                  ${this.renderUserButtons(3, true)}
                </div>
              </div>
            `
          : nothing
      }
    `;
  }

  private renderSignInSmall() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('Sign in')}</h3>
      </div>
      <div
        class=${classMap({
          'login-container': true,
          'signin-only': !this.showRecentUsers,
        })}
      >
        ${
          this.showUsername
            ? this.renderTextInput(
                msg('Username'),
                HTMLInputTypeAttribute.Text,
                this.username,
                this.handleUsernameInput.bind(this),
                this.usernameError
              )
            : nothing
        }
        ${
          this.showPassword
            ? this.renderTextInput(
                msg('Password'),
                HTMLInputTypeAttribute.Password,
                this.password,
                this.handlePasswordInput.bind(this),
                this.passwordError
              )
            : nothing
        }
        <obc-button
          variant=${ButtonVariant.raised}
          fullWidth
          @click=${this.handleSignInClick}
        >
          ${msg('Sign in')}
        </obc-button>
      </div>
      ${
        this.showRecentUsers
          ? html`
              <div class="divider" aria-hidden="true"></div>
              <div class="recent-container recent">
                <div class="title-container">
                  <div class="subtitle">${msg('Recent')}</div>
                </div>
                <div class="actions-container">
                  ${this.renderUserButtons(3, false)}
                </div>
              </div>
            `
          : nothing
      }
    `;
  }

  private renderUserSignIn() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('Sign in')}</h3>
      </div>
      <div
        class=${classMap({
          'login-container': true,
          'signin-only': !this.showRecentUsers,
        })}
      >
        <div class="user-primary">
          ${this.renderUserProfile('vertical', 'large')}
        </div>
        <div class="fields">
          ${
            this.showPassword
              ? this.renderTextInput(
                  msg('Password'),
                  HTMLInputTypeAttribute.Password,
                  this.password,
                  this.handlePasswordInput.bind(this),
                  this.passwordError
                )
              : nothing
          }
          <obc-button
            variant=${ButtonVariant.raised}
            fullWidth
            @click=${this.handleSignInClick}
          >
            ${msg('Sign in')}
          </obc-button>
          ${
            this.showUseAnotherAccount
              ? html`
                  <obc-button
                    variant=${ButtonVariant.normal}
                    fullWidth
                    @click=${this.handleUseAnotherAccountClick}
                  >
                    ${msg('Use another account')}
                  </obc-button>
                `
              : nothing
          }
        </div>
      </div>
      ${
        this.showRecentUsers
          ? html`
              <div class="recent-container">
                <div class="title-container">
                  <div class="subtitle">${msg('Recently signed in')}</div>
                </div>
                <div class="actions-container">
                  ${this.renderUserButtons(3, true)}
                </div>
              </div>
            `
          : nothing
      }
    `;
  }

  private renderUserSignInSmall() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('Sign in')}</h3>
      </div>
      <div class="user-container">
        ${this.renderUserProfile('horizontal', 'regular')}
      </div>
      <div
        class=${classMap({
          'login-container': true,
          'signin-only': !this.showRecentUsers,
        })}
      >
        ${
          this.showPassword
            ? this.renderTextInput(
                msg('Password'),
                HTMLInputTypeAttribute.Password,
                this.password,
                this.handlePasswordInput.bind(this),
                this.passwordError
              )
            : nothing
        }
        <obc-button
          variant=${ButtonVariant.raised}
          fullWidth
          @click=${this.handleSignInClick}
        >
          ${msg('Sign in')}
        </obc-button>
        ${
          this.showUseAnotherAccount
            ? html`
                <obc-button
                  variant=${ButtonVariant.normal}
                  fullWidth
                  @click=${this.handleUseAnotherAccountClick}
                >
                  ${msg('Use another account')}
                </obc-button>
              `
            : nothing
        }
      </div>
      ${
        this.showRecentUsers
          ? html`
              <div class="divider" aria-hidden="true"></div>
              <div class="recent-container recent">
                <div class="title-container">
                  <div class="subtitle">${msg('Recent')}</div>
                </div>
                <div class="actions-container">
                  ${this.renderUserButtons(3, false)}
                </div>
              </div>
            `
          : nothing
      }
    `;
  }

  private renderLoadingSignIn() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('Sign in')}</h3>
      </div>
      <div class="user-primary loading">
        ${this.renderUserProfile('vertical', 'large')}
        <obc-progress-bar
          class="progress"
          type=${ProgressBarType.linear}
          mode=${ProgressBarMode.indeterminate}
          .showValue=${false}
        ></obc-progress-bar>
      </div>
    `;
  }

  private renderLoadingSignInSmall() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('Sign in')}</h3>
      </div>
      <div class="user-primary loading">
        ${this.renderUserProfile('horizontal', 'regular')}
        <obc-progress-bar
          class="progress"
          type=${ProgressBarType.linear}
          mode=${ProgressBarMode.indeterminate}
          .showValue=${false}
        ></obc-progress-bar>
      </div>
    `;
  }

  private renderSignedIn() {
    return html`
      <div class="title-container">
        <h3 class="title">${msg('User')}</h3>
      </div>
      <div class="user-primary signed-in">
        ${this.renderUserProfile('vertical', 'large')}
      </div>
      <div class="divider" aria-hidden="true"></div>
      ${
        this.signedInActions.length
          ? html`
              <div class="nav-container">
                ${this.signedInActions.map((action) => {
                  const normalizedId = this.normalizeActionId(action.id);
                  return html`
                    <obc-navigation-item
                      .label=${action.label}
                      hasIcon
                      @click=${() => this.handleSignedInActionClick(action)}
                    >
                      <span slot="icon">
                        <slot name="signed-in-action-icon-${normalizedId}">
                          ${this.getSignedInActionIcon(normalizedId)}
                        </slot>
                      </span>
                    </obc-navigation-item>
                  `;
                })}
              </div>
            `
          : nothing
      }
      <div class="button-container">
        <obc-button
          variant=${ButtonVariant.normal}
          fullWidth
          @click=${this.handleSignOutClick}
        >
          ${msg('Sign out')}
        </obc-button>
      </div>
    `;
  }

  private renderSignedInSmall() {
    const primaryAction = this.signedInActions.find(
      (action) => action.id === this.primaryActionId
    );
    return html`
      <div class="title-container">
        <h3 class="title">${msg('User')}</h3>
      </div>
      <div class="user-container">
        ${this.renderUserProfile('horizontal', 'regular')}
      </div>
      <div class="button-container">
        ${
          primaryAction
            ? html`
                <obc-button
                  variant=${ButtonVariant.normal}
                  fullWidth
                  @click=${() => this.handleSignedInActionClick(primaryAction)}
                >
                  ${primaryAction.label}
                </obc-button>
              `
            : nothing
        }
        <obc-button
          variant=${ButtonVariant.normal}
          fullWidth
          @click=${this.handleSignOutClick}
        >
          ${msg('Sign out')}
        </obc-button>
      </div>
    `;
  }

  override render() {
    let content: TemplateResult | symbol = nothing;
    if (this.type === ObcUserMenuType.signIn) {
      content =
        this.size === ObcUserMenuSize.small
          ? this.renderSignInSmall()
          : this.renderSignIn();
    }
    if (this.type === ObcUserMenuType.userSignIn) {
      content =
        this.size === ObcUserMenuSize.small
          ? this.renderUserSignInSmall()
          : this.renderUserSignIn();
    }
    if (this.type === ObcUserMenuType.loadingSignIn) {
      content =
        this.size === ObcUserMenuSize.small
          ? this.renderLoadingSignInSmall()
          : this.renderLoadingSignIn();
    }
    if (this.type === ObcUserMenuType.signedIn) {
      content =
        this.size === ObcUserMenuSize.small
          ? this.renderSignedInSmall()
          : this.renderSignedIn();
    }

    return html`
      <div
        class=${classMap({
          card: true,
          [`size-${this.size}`]: true,
          [`type-${this.type}`]: true,
        })}
      >
        ${content}
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-user-menu': ObcUserMenu;
  }
}
