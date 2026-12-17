import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { DemoProps } from "../types";

/** 一张工作区设置卡片, 全是原生组件; skin=multica 时整块套上 data-skin="multica", site 时跟随顶栏的皮肤 */
export default function MulticaSkinDemo({ values }: DemoProps) {
  const [notify, setNotify] = React.useState(true);
  return (
    <TooltipProvider delayDuration={300}>
      <div data-skin={values.skin === "multica" ? "multica" : undefined} className="grid w-full place-items-center bg-sidebar p-6 text-foreground sm:p-10">
        <Card className="w-full max-w-[460px]">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline" dot="success">运行中</Badge>
              <Badge variant="secondary">3 个智能体</Badge>
            </div>
            <CardTitle className="mt-2">工作区设置</CardTitle>
            <CardDescription>新建的 issue 按这里的规则分派给成员和智能体。</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <Tabs defaultValue="general">
              <TabsList className="w-full">
                <TabsTrigger value="general">常规</TabsTrigger>
                <TabsTrigger value="members">成员</TabsTrigger>
                <TabsTrigger value="labels">标签</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="grid gap-2">
              <Label htmlFor="mz-name">工作区名称</Label>
              <Input id="mz-name" placeholder="例如: 前端平台组" defaultValue="HX 工作台" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label>默认负责人</Label>
              <Select defaultValue="agent">
                <SelectTrigger size="sm" className="w-40" aria-label="默认负责人"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="agent">编码智能体</SelectItem>
                  <SelectItem value="me">我自己</SelectItem>
                  <SelectItem value="none">不分派</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="grid gap-1">
                <Label htmlFor="mz-notify">状态变化时通知我</Label>
                <p className="text-sm text-muted-foreground">issue 被关闭或智能体需要确认时</p>
              </div>
              <Switch id="mz-notify" checked={notify} onCheckedChange={setNotify} />
            </div>
          </CardContent>
          <CardFooter className="justify-between gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">更多操作</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem>复制工作区链接</DropdownMenuItem>
                <DropdownMenuItem>导出 issue</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">归档工作区</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="flex gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm">取消</Button>
                </TooltipTrigger>
                <TooltipContent>放弃未保存的修改</TooltipContent>
              </Tooltip>
              <Button size="sm">保存</Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </TooltipProvider>
  );
}
