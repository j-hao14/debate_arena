CREATE TABLE `access_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`ipAddress` varchar(45) NOT NULL,
	`attemptedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `access_attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `room_access_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`code` varchar(6) NOT NULL,
	`codeHash` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp,
	CONSTRAINT `room_access_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `room_access_codes_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `tone_analysis` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`speechId` int,
	`speakerRole` varchar(64),
	`team` varchar(32) NOT NULL,
	`confidence` int DEFAULT 0,
	`persuasiveness` int DEFAULT 0,
	`empathy` int DEFAULT 0,
	`aggression` int DEFAULT 0,
	`clarity` int DEFAULT 0,
	`engagement` int DEFAULT 0,
	`summary` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tone_analysis_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `debate_rooms` ADD `visibility` enum('public','private') DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE `debate_rooms` ADD `accessCodeHash` varchar(64);