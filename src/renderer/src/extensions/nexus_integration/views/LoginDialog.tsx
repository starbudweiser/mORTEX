import * as React from "react";
import { FormControl, FormGroup } from "react-bootstrap";
import type { WithTranslation } from "react-i18next";

import { ComponentEx, translate } from "../../../controls/ComponentEx";
import Icon from "../../../controls/Icon";
import Modal from "../../../controls/Modal";
import Spinner from "../../../controls/Spinner";
import { Button, IconButton } from "../../../controls/TooltipControls";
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
          <IconButton
            className="close-button"
            id="btn-close-login"
            onClick={this.close}
            tooltip={t("Close")}
            icon="close"
          />
          <div className="login-content">
            <Icon
              className="nexus-header"
              name="nexus-header"
              svgStyle="#login-dialog path { fill: black }"
            />
            <h2>{t("Sign in with your personal API key")}</h2>
            <p>
              {t(
                "mORTEX connects to Nexus Mods with the personal API key of your account, which you will find on the API keys page of the site.",
              )}
            </p>

            <ol className="login-apikey-steps">
              <li>
                <p>{t("Open the API keys page and sign in to Nexus Mods if asked.")}</p>
                <Button tooltip={t("Open the API keys page")} onClick={this.openApiKeysPage}>
                  {t("Open the API keys page")}
                </Button>
              </li>
              <li>
                <p>{t("Copy your personal API key, paste it below, then click Save.")}</p>
                <form onSubmit={this.submit}>
                  <FormGroup validationState={error !== undefined ? "error" : null}>
                    <FormControl
                      id="login-apikey-input"
                      className="login-apikey-input"
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={t("Personal API key")}
                      value={apiKeyInput}
                      onChange={this.updateAPIKey}
                      onKeyDown={this.onKeyDown}
                      disabled={checking}
                    />
                    <Button
                      id="btn-login-apikey-paste"
                      className="login-apikey-paste"
                      tooltip={t("Paste")}
                      onClick={this.pasteFromClipboard}
                      disabled={checking}
                    >
                      {t("Paste")}
                    </Button>
                  </FormGroup>
                </form>
              </li>
            </ol>

            <Button
              id="btn-login-apikey-save"
              tooltip={t("Save")}
              onClick={this.save}
              disabled={!canSave}
            >
              {checking ? <Spinner /> : null}
              {t("Save")}
            </Button>

            <div
              className="login-invalid-key-group"
              style={{ visibility: error !== undefined ? "visible" : "hidden" }}
            >
              <p className="login-invalid-key-danger">
                {error === "network"
                  ? t("Nexus Mods could not be reached.")
                  : t("Nexus Mods did not accept this API key.")}
              </p>
              <p className="login-invalid-key-details">
                {error === "network"
                  ? t("Check your internet connection, then try again.")
                  : t(
                      "Check that you copied the whole key, without spaces, from the API keys page, then try again.",
                    )}
              </p>
            </div>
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
