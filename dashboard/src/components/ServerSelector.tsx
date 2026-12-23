import React from 'react';
import type { DiscordGuild, BotInfo, UserProfile } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import {
  ShieldCheck,
  ArrowRight,
  PlusCircle,
  LogIn,
  Server,
  HelpCircle,
} from 'lucide-react';

interface ServerSelectorProps {
  guilds: DiscordGuild[];
  botInfo: BotInfo | null;
  user: UserProfile | null;
  onSelectGuild: (guild: DiscordGuild) => void;
  onLogin: () => void;
  onOpenOAuthHelp: () => void;
}

export const ServerSelector: React.FC<ServerSelectorProps> = ({
  guilds,
  botInfo,
  user,
  onSelectGuild,
  onLogin,
  onOpenOAuthHelp,
}) => {
  const inviteUrl = botInfo?.inviteUrl || 'https://discord.com/oauth2/authorize?client_id=1542002837133721701&permissions=8&scope=bot%20applications.commands';

  // 1. If user is NOT logged in: Never show any servers
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <Card className="max-w-lg w-full text-center border-zinc-800/80 bg-zinc-900/40 p-8 shadow-2xl relative overflow-hidden">
          {/* Subtle glow accent */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="mx-auto w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-6 shadow-inner">
            <Server className="w-7 h-7 text-indigo-400" />
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-zinc-100 mb-2">
            Server Management Console
          </h2>
          <p className="text-sm text-zinc-400 mb-8 max-w-sm mx-auto leading-relaxed">
            Please log in with Discord to verify administrative permissions and load your servers.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="discord" size="lg" onClick={onLogin} className="gap-2 shadow-lg shadow-[#5865F2]/20">
              <LogIn className="w-4 h-4" /> Log in with Discord
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={onOpenOAuthHelp}
              className="gap-2 text-zinc-400 hover:text-zinc-200"
            >
              <HelpCircle className="w-4 h-4" /> Setup Guide
            </Button>
          </div>

          <div className="mt-8 pt-6 border-t border-zinc-800/60 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="w-4 h-4 text-emerald-500/80" />
            <span>End-to-end OAuth2 admin permission verification</span>
          </div>
        </Card>
      </div>
    );
  }

  // 2. If user IS logged in: Render only verified servers
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-zinc-800/60">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-100">Your Connected Servers</h2>
          <p className="text-sm text-zinc-400">
            Servers where you have administrator privileges and Code Render is active.
          </p>
        </div>
        <Badge variant="outline" className="text-zinc-400 border-zinc-800">
          {guilds.length} Active {guilds.length === 1 ? 'Server' : 'Servers'}
        </Badge>
      </div>

      {guilds.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-zinc-800 bg-zinc-900/20">
          <div className="mx-auto w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
            <Server className="w-6 h-6 text-zinc-500" />
          </div>
          <CardTitle className="text-lg font-semibold text-zinc-200 mb-2">No Active Servers Found</CardTitle>
          <CardDescription className="max-w-md mx-auto mb-6 text-zinc-400 text-sm">
            You don't currently administrate any servers that have Code Render installed. Add the bot to one of your servers to begin managing it.
          </CardDescription>
          <Button
            variant="discord"
            className="gap-2 inline-flex"
            onClick={() => window.open(inviteUrl, '_blank')}
          >
            <PlusCircle className="w-4 h-4" /> Add to your server
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {guilds.map((guild) => {
            const iconUrl = guild.icon
              ? guild.icon.startsWith('http')
                ? guild.icon
                : `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`
              : null;

            return (
              <Card
                key={guild.id}
                className="hover:border-zinc-700 transition-all duration-200 group flex flex-col justify-between"
              >
                <CardHeader className="p-5 pb-4">
                  <div className="flex items-center gap-3.5">
                    {iconUrl ? (
                      <img
                        src={iconUrl}
                        alt={guild.name}
                        className="w-12 h-12 rounded-xl object-cover border border-zinc-800 group-hover:border-zinc-700 transition-colors"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-zinc-300 text-base">
                        {guild.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-zinc-100 truncate text-sm leading-tight mb-1">
                        {guild.name}
                      </h4>
                      <Badge variant="success" className="text-[11px] py-0 px-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1" />
                        Admin Verified
                      </Badge>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-5 pt-0">
                  <div className="flex items-center justify-between text-xs text-zinc-500 pt-3 border-t border-zinc-800/60 mb-4">
                    <span>Server ID</span>
                    <span className="font-mono text-zinc-400">{guild.id}</span>
                  </div>

                  <Button
                    variant="secondary"
                    className="w-full justify-between group-hover:bg-zinc-100 group-hover:text-zinc-950 transition-all font-medium text-xs h-9"
                    onClick={() => onSelectGuild(guild)}
                  >
                    <span>Manage Server</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
