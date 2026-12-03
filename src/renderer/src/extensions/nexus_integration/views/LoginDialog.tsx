import * as React from "react";
import type { WithTranslation } from "react-i18next";

import { ComponentEx, translate } from "../../../controls/ComponentEx";
import Icon from "../../../controls/Icon";
import Modal from "../../../controls/Modal";
import { log } from "../../../util/log";
import opn from "../../../util/opn";
import { API_KEYS_URL } from "../constants";

/**
 * Sign in to Nexus Mods with the user's personal API key. mORTEX has no OAuth client of its own,
 * so the dialog never starts an OAuth flow: the user copies their key from the API keys page of
 * their Nexus Mods account and pastes it here.
 */
export interface IBaseProps extends WithTranslation {
  visible: boolean;
  onHide: () => void;
  onCancelLogin: () => void;
  /** Validates the key with Nexus Mods and signs in. Rejects when the key is refused. */
  onSubmitKey: (key: string) => Promise<unknown>;
}

interface ILoginDialogState {
  apiKeyInput: string;
  checking: boolean;
  error: "refused" | "network" | undefined;
}

// Personal API keys are long base64-like strings; anything shorter is a bad paste.
const MIN_KEY_LENGTH = 20;

function errorKind(err: unknown): "refused" | "network" {
  const status = (err as { statusCode?: number })?.statusCode;
  const code = (err as { code?: string })?.code;
  if (status === 401 || status === 403 || status === 404) {
    return "refused";
  }
  if (status === undefined && code !== undefined) {
    return "network";
  }
  return status !== undefined && status >= 500 ? "network" : "refused";
}

class LoginDialog extends ComponentEx<IBaseProps, ILoginDialogState> {
  constructor(props: IBaseProps) {
    super(props);
    this.initState({ apiKeyInput: "", checking: false, error: undefined });
  }

  public UNSAFE_componentWillReceiveProps(newProps: IBaseProps) {
    if (newProps.visible && !this.props.visible) {
      this.nextState.apiKeyInput = "";
      this.nextState.error = undefined;
      this.nextState.checking = false;
    }
  }

  public render(): JSX.Element {
    const { t, visible } = this.props;
    const { apiKeyInput, checking, error } = this.state;
    const canSave = apiKeyInput.trim().length >= MIN_KEY_LENGTH && !checking;

    return (
      <Modal backdrop="static" id="login-dialog" show={visible} onHide={this.close}>
        <Modal.Body>
          <div className="login-apikey">
            <div className="login-apikey-head">
              <div className="login-apikey-logo">
                <Icon name="nexus" />
              </div>
              <h2>{t("Sign in to Nexus Mods")}</h2>
              <button
                type="button"
                id="btn-close-login"
                className="login-apikey-close"
                title={t("Close")}
                onClick={this.close}
              >
                <Icon name="close" />
              </button>
            </div>

            <form className="login-apikey-body" onSubmit={this.submit}>
              <p className="login-apikey-intro">
                {t("mORTEX signs in with the personal API key of your Nexus Mods account.")}
              </p>

              <div className="login-apikey-step">
                <div className="login-apikey-num">1</div>
                <div className="login-apikey-step-content">
                  <p className="login-apikey-step-title">{t("Open the API keys page")}</p>
                  <p className="login-apikey-hint">
                    {t("Sign in to Nexus Mods if the site asks you to.")}
                  </p>
                  <button type="button" className="login-apikey-btn" onClick={this.openApiKeysPage}>
                    {t("Open the API keys page")} ↗
                  </button>
                </div>
              </div>

              <div className="login-apikey-step">
                <div className="login-apikey-num">2</div>
                <div className="login-apikey-step-content">
                  <p className="login-apikey-step-title">{t("Paste your personal key")}</p>
                  <p className="login-apikey-hint">
                    {t("Copy the key on the page, then paste it here.")}
                  </p>
                  <div className="login-apikey-field">
                    <input
                      id="login-apikey-input"
                      className={
                        "login-apikey-input" +
                        (error !== undefined ? " login-apikey-input-error" : "")
                      }
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={t("Personal API key")}
                      value={apiKeyInput}
                      onChange={this.updateAPIKey}
                      onKeyDown={this.onKeyDown}
                      disabled={checking}
                    />
                    <button
                      type="button"
                      id="btn-login-apikey-paste"
                      className="login-apikey-btn"
                      onClick={this.pasteFromClipboard}
                      disabled={checking}
                    >
                      {t("Paste")}
                    </button>
                  </div>
                  {error !== undefined ? (
                    <div className="login-apikey-error">
                      <strong>
                        {error === "network"
                          ? t("Nexus Mods could not be reached.")
                          : t("Nexus Mods did not accept this API key.")}
                      </strong>
                      {error === "network"
                        ? t("Check your internet connection, then try again.")
                        : t("Check that you copied the whole key, without spaces, then try again.")}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="login-apikey-foot">
                <button
                  type="button"
                  className="login-apikey-btn login-apikey-btn-ghost"
                  onClick={this.close}
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  id="btn-login-apikey-save"
                  className={
                    "login-apikey-btn login-apikey-btn-primary" + (checking ? " is-checking" : "")
                  }
                  disabled={!canSave}
                >
                  {checking ? <span className="login-apikey-spin" /> : null}
                  {checking ? t("Checking…") : t("Save")}
                </button>
              </div>
            </form>
          </div>
        </Modal.Body>
      </Modal>
    );
  }

  private updateAPIKey = (evt: React.FormEvent<any>) => {
    this.nextState.apiKeyInput = String((evt.target as HTMLInputElement).value ?? "").replace(
      /\s/g,
      "",
    );
    this.nextState.error = undefined;
  };

  // mORTEX has no native Edit menu, so ⌘V never reaches the field: read the clipboard ourselves
  private pasteFromClipboard = () => {
    window.api.clipboard
      .readText()
      .then((text: string) => {
        this.nextState.apiKeyInput = String(text ?? "").replace(/\s/g, "");
        this.nextState.error = undefined;
      })
      .catch(() => undefined);
  };

  private onKeyDown = (evt: React.KeyboardEvent<any>) => {
    if ((evt.metaKey || evt.ctrlKey) && evt.key.toLowerCase() === "v") {
      evt.preventDefault();
      this.pasteFromClipboard();
    }
  };

  private submit = (evt: React.FormEvent<any>) => {
    evt.preventDefault();
    this.save();
  };

  private save = () => {
    const { onHide, onSubmitKey } = this.props;
    const key = this.state.apiKeyInput.trim();
    if (key.length < MIN_KEY_LENGTH || this.state.checking) {
      return;
    }
    this.nextState.checking = true;
    this.nextState.error = undefined;
    onSubmitKey(key)
      .then(() => {
        this.nextState.checking = false;
        this.nextState.apiKeyInput = "";
        onHide();
      })
      .catch((err: unknown) => {
        // never log the key itself
        log("info", "API key sign-in failed", {
          statusCode: (err as { statusCode?: number })?.statusCode,
          code: (err as { code?: string })?.code,
        });
        this.nextState.checking = false;
        this.nextState.error = errorKind(err);
      });
  };

  private openApiKeysPage = () => {
    opn(API_KEYS_URL).catch(() => null);
  };

  private close = () => {
    const { onCancelLogin, onHide } = this.props;
    this.nextState.apiKeyInput = "";
    this.nextState.error = undefined;
    onCancelLogin();
    onHide();
  };
}

export default translate(["common"])(LoginDialog) as React.ComponentClass<
  Omit<IBaseProps, keyof WithTranslation>
>;
