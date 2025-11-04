"use client";

import React, { useState, useEffect } from "react";
import axios, { AxiosError } from "axios";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CardHeader, CardContent, Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import * as z from "zod";
import { ApiResponse } from "@/types/ApiResponse";
import Link from "next/link";
import { useParams } from "next/navigation";
import { messageSchema } from "@/schemas/messageSchema";

const specialChar = "||";

const parseStringMessages = (messageString: string): string[] => {
  if (!messageString) return [];
  return messageString
    .split(specialChar)
    .map((m) => m.trim())
    .filter((msg) => msg.length > 0);
};

export default function SendMessage() {
  const params = useParams<{ username: string }>();
  const username = params.username;

  const form = useForm<z.infer<typeof messageSchema>>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      content: "",
    },
  });

  const messageContent = form.watch("content");

  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestLoading, setIsSuggestLoading] = useState(false);
  const [suggestedMessages, setSuggestedMessages] = useState<string[]>([]);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  // Debug logs
  useEffect(() => {
    console.log("=== SUGGESTIONS DEBUG ===");
    console.log("Suggested messages:", suggestedMessages);
    console.log("Suggest loading:", isSuggestLoading);
    console.log("Suggest error:", suggestError);
    console.log("=========================");
  }, [suggestedMessages, isSuggestLoading, suggestError]);

  const handleMessageClick = (message: string) => {
    form.setValue("content", message);
    toast.success("Message added to input!");
  };

  const onSubmit = async (data: z.infer<typeof messageSchema>) => {
    setIsLoading(true);
    try {
      const response = await axios.post<ApiResponse>("/api/send-message", {
        ...data,
        username,
      });

      toast.success(response.data.message);
      form.reset({ ...form.getValues(), content: "" });
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.error("Error", {
        description:
          axiosError.response?.data.message ?? "Failed to send message",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSuggestedMessages = async () => {
    setIsSuggestLoading(true);
    setSuggestError(null);
    setSuggestedMessages([]);
    try {
      console.log("🔄 Fetching messages from /api/suggest-messages...");
      const res = await axios.post("/api/suggest-messages");
      // expect server returns { completion: string, success: boolean, ... }
      const completion: string = res.data?.completion ?? "";
      if (!completion) {
        throw new Error(
          res.data?.error ?? "Empty completion from suggest-messages route"
        );
      }
      const messages = parseStringMessages(completion);
      if (messages.length === 0) {
        throw new Error("No messages parsed from completion");
      }
      setSuggestedMessages(messages);
      toast.success(`Generated ${messages.length} messages!`);
    } catch (err: any) {
      console.error("Error fetching suggested messages:", err);
      setSuggestError(err?.message ?? "Failed to fetch suggestions");
      toast.error("AI suggestions unavailable. Using fallback messages.");
      // optional: set fallback (same as backend)
      const fallback = [
        "What's something you're passionate about?",
        "If you could travel anywhere, where would you go?",
        "What's the best piece of advice you've ever received?",
      ];
      setSuggestedMessages(fallback);
    } finally {
      setIsSuggestLoading(false);
    }
  };

  return (
    <div className="container mx-auto my-8 p-6 bg-white rounded max-w-4xl">
      <h1 className="text-4xl font-bold mb-6 text-center">Public Profile Link</h1>

      <div className="bg-blue-50 p-4 rounded mb-4">
        <p className="text-sm text-blue-700">
          <strong>Powered by Google Gemini AI</strong> - Free and fast AI message suggestions
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Send Anonymous Message to @{username}</FormLabel>
                <FormControl>
                  <Textarea placeholder="Write your anonymous message here" className="resize-none" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-center">
            {isLoading ? (
              <Button disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Please wait
              </Button>
            ) : (
              <Button type="submit" disabled={isLoading || !messageContent}>
                Send It
              </Button>
            )}
          </div>
        </form>
      </Form>

      <div className="space-y-4 my-8">
        <div className="space-y-2">
          <Button onClick={fetchSuggestedMessages} className="my-4" disabled={isSuggestLoading}>
            {isSuggestLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gemini AI is thinking...
              </>
            ) : (
              "🤖 Google Gemini Suggestions"
            )}
          </Button>
          <p className="text-sm text-gray-600">Click on any message below to select it.</p>
        </div>

        <Card>
          <CardHeader>
            <h3 className="text-xl font-semibold">AI Suggested Messages</h3>
            <p className="text-sm text-gray-500">Powered by Google Gemini - 100% Free</p>
          </CardHeader>

          <CardContent className="flex flex-col space-y-4">
            {suggestError ? (
              <div className="text-center p-4">
                <p className="text-red-500 mb-2">AI temporarily unavailable</p>
                <p className="text-sm text-gray-600 mb-3">Using smart fallback messages</p>
                <Button variant="outline" onClick={fetchSuggestedMessages}>
                  Try Again
                </Button>
              </div>
            ) : isSuggestLoading ? (
              <div className="flex flex-col items-center justify-center p-4">
                <Loader2 className="h-8 w-8 animate-spin mb-2" />
                <p>Google Gemini is generating creative questions...</p>
                <p className="text-sm text-gray-500 mt-1">This might take a few seconds</p>
              </div>
            ) : suggestedMessages.length > 0 ? (
              <div className="space-y-3">
                {suggestedMessages.map((message, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="w-full text-left h-auto py-3 px-4 whitespace-normal hover:bg-blue-50 transition-colors border-blue-200"
                    onClick={() => handleMessageClick(message)}
                  >
                    <span className="text-lg">"{message}"</span>
                  </Button>
                ))}
              </div>
            ) : (
              <div className="text-center p-4 text-gray-500">
                <p>Click the button above to generate AI-powered message suggestions!</p>
                <p className="text-sm mt-1">Using Google Gemini - Free and fast</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Separator className="my-6" />
      <div className="text-center">
        <div className="mb-4">Get Your Message Board</div>
        <Link href={"/sign-up"}>
          <Button>Create Your Account</Button>
        </Link>
      </div>
    </div>
  );
}
