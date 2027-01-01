import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { Logger, messageBuilder } from "../../shared/utils/Logger/index.ts";
import { DEFAULT_BAN_REASON } from "./config.ts";
import { moderationForm } from "./form.ts";
import { ModerationManager } from "./manager.ts";

const LIST_PREVIEW_LIMIT = 20;

function sendFeedback(sender: Player | undefined, text: string): void {
  const formatted = messageBuilder(text, "Moderation");
  if (sender?.isValid) {
    sender.sendMessage(formatted);
  } else {
    Logger.info(formatted);
  }
}

const moderationCommand = new CustomCommandBuilder()
  .setName("moderation")
  .setDescription("Manage player bans")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .enum("moderationaction", ["form", "ban", "unban", "list"], true)
  .string("target", true)
  .string("reason", true)
  .handler((origin, rawAction, rawTarget, rawReason) => {
    const sender =
      origin.sourceEntity instanceof Player ? origin.sourceEntity : undefined;
    const action = typeof rawAction === "string" ? rawAction : "form";
    const target = typeof rawTarget === "string" ? rawTarget.trim() : "";
    const reason =
      typeof rawReason === "string" && rawReason.trim().length > 0
        ? rawReason.trim()
        : DEFAULT_BAN_REASON;
    const senderName = sender?.name ?? "Server";

    if (action === "form") {
      if (!sender) {
        return CustomCommandBuilder.failure(
          "This command can only be executed by a player.",
        );
      }
      system.run(() => {
        if (!sender.isValid) return;
        void moderationForm(sender);
      });
      return CustomCommandBuilder.success();
    }

    if (action === "ban") {
      if (target.length === 0) {
        return CustomCommandBuilder.failure("Target player name is required.");
      }
      system.run(() => {
        const res = ModerationManager.banByName(target, reason, senderName);
        if (res.ok) {
          const suffix = res.offline
            ? " (offline name ban; binds to ID on join)"
            : res.kicked
              ? ""
              : " (kick command failed; enforced on rejoin)";
          sendFeedback(
            sender,
            `Banned "${res.entry.name}": ${res.entry.reason}${suffix}`,
          );
        } else {
          sendFeedback(sender, res.error);
        }
      });
      return CustomCommandBuilder.success();
    }

    if (action === "unban") {
      if (target.length === 0) {
        return CustomCommandBuilder.failure(
          "Target player name or ID is required.",
        );
      }
      system.run(() => {
        const removed = ModerationManager.unbanByNameOrId(target);
        if (removed) {
          sendFeedback(sender, `Unbanned "${removed.name}".`);
        } else {
          sendFeedback(sender, `No ban entry matched "${target}".`);
        }
      });
      return CustomCommandBuilder.success();
    }

    if (action === "list") {
      system.run(() => {
        const bans = ModerationManager.listBans();
        if (bans.length === 0) {
          sendFeedback(sender, "No banned players.");
          return;
        }
        const shown = bans.slice(0, LIST_PREVIEW_LIMIT);
        const lines = [
          `Banned Players (${bans.length}):`,
          ...shown.map((entry) => {
            const tag = entry.matchType === "name" ? "[NAME]" : "[ID]";
            return `  ${tag} ${entry.name} - ${entry.reason} (by ${entry.bannedBy})`;
          }),
        ];
        if (bans.length > LIST_PREVIEW_LIMIT) {
          lines.push(`  ...and ${bans.length - LIST_PREVIEW_LIMIT} more`);
        }
        sendFeedback(sender, lines.join("\n"));
      });
      return CustomCommandBuilder.success();
    }

    return CustomCommandBuilder.failure(`Unknown action: ${action}`);
  });

CustomCommandManager.register(moderationCommand);
