import type { ReactNode } from "react"

import cn from "classnames"

import { GitHubIcon } from "#src/components/icons/icons.tsx"
import { Tip } from "#src/components/ui/Tip.tsx"

import { SettingsMenu } from "./SettingsMenu"
import style from "./TopBarActions.module.css"

export type TopBarActionsProps = {
  hideGithubLink?: boolean
  children?: ReactNode
}

export const TopBarActions = ({ hideGithubLink = false, children }: TopBarActionsProps) => {
  return (
    <div className={style.actions}>
      {children}
      {!hideGithubLink && (
        <a
          href="https://github.com/niels4/math-viz"
          className={cn(style.round_button, style.github_link)}
          aria-label="GitHub repository"
          target="_blank"
          rel="noreferrer"
        >
          <GitHubIcon />
          <Tip className={style.tip}>GitHub repository</Tip>
        </a>
      )}
      <SettingsMenu />
    </div>
  )
}
