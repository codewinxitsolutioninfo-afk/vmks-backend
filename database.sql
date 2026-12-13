-- Vyasan Mukti database: all tables + demo data (owner, 2 centres, staff, wards, beds, medicines).
-- Import this ONCE into an EMPTY database with phpMyAdmin (Import tab).
SET FOREIGN_KEY_CHECKS=0;

-- CreateTable
CREATE TABLE `Center` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(8) NOT NULL,
    `city` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `phone` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `regNo` VARCHAR(191) NULL,
    `upiId` VARCHAR(191) NULL,
    `plan` ENUM('TRIAL', 'BASIC', 'STANDARD', 'PREMIUM') NOT NULL DEFAULT 'TRIAL',
    `maxBeds` INTEGER NOT NULL DEFAULT 40,
    `maxStaff` INTEGER NOT NULL DEFAULT 10,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `paidUntil` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Center_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'DOCTOR', 'COUNSELLOR', 'NURSE') NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Patient` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `regNo` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `dob` DATETIME(3) NULL,
    `gender` ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL,
    `address` TEXT NULL,
    `phone` VARCHAR(191) NULL,
    `photoUrl` VARCHAR(191) NULL,
    `aadhaarLast4` VARCHAR(4) NULL,
    `addictionType` VARCHAR(191) NOT NULL,
    `addictionYears` INTEGER NULL,
    `substances` TEXT NULL,
    `medicalHistory` TEXT NULL,
    `allergies` VARCHAR(191) NULL,
    `guardianName` VARCHAR(191) NULL,
    `guardianRelation` VARCHAR(191) NULL,
    `guardianPhone` VARCHAR(191) NULL,
    `status` ENUM('ADMITTED', 'OPD', 'DISCHARGED', 'RELAPSED', 'FOLLOW_UP') NOT NULL DEFAULT 'OPD',
    `soberSince` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Patient_name_idx`(`name`),
    INDEX `Patient_phone_idx`(`phone`),
    INDEX `Patient_status_idx`(`status`),
    INDEX `Patient_centerId_idx`(`centerId`),
    UNIQUE INDEX `Patient_centerId_regNo_key`(`centerId`, `regNo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Assessment` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `score` INTEGER NOT NULL,
    `riskLevel` VARCHAR(191) NOT NULL,
    `answers` JSON NULL,
    `notes` TEXT NULL,
    `assessedById` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Assessment_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Ward` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `gender` ENUM('MALE', 'FEMALE', 'OTHER') NULL,

    INDEX `Ward_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Bed` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `wardId` VARCHAR(191) NOT NULL,
    `number` VARCHAR(191) NOT NULL,
    `occupied` BOOLEAN NOT NULL DEFAULT false,

    INDEX `Bed_centerId_idx`(`centerId`),
    UNIQUE INDEX `Bed_wardId_number_key`(`wardId`, `number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Admission` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `bedId` VARCHAR(191) NULL,
    `type` ENUM('IPD', 'OPD') NOT NULL,
    `admitDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expectedDays` INTEGER NULL,
    `dischargeDate` DATETIME(3) NULL,
    `dischargeNote` TEXT NULL,
    `reason` TEXT NULL,

    INDEX `Admission_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TreatmentPlan` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `doctorId` VARCHAR(191) NOT NULL,
    `goals` TEXT NOT NULL,
    `therapyType` VARCHAR(191) NOT NULL,
    `phase` VARCHAR(191) NOT NULL,
    `startDate` DATETIME(3) NOT NULL,
    `endDate` DATETIME(3) NULL,
    `progress` INTEGER NOT NULL DEFAULT 0,

    INDEX `TreatmentPlan_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CounsellingSession` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NULL,
    `counsellorId` VARCHAR(191) NOT NULL,
    `type` ENUM('INDIVIDUAL', 'GROUP', 'FAMILY') NOT NULL,
    `title` VARCHAR(191) NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `durationMin` INTEGER NOT NULL DEFAULT 45,
    `notes` TEXT NULL,
    `status` ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED', 'MISSED') NOT NULL DEFAULT 'SCHEDULED',

    INDEX `CounsellingSession_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DailyNote` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `nurseId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `bpSys` INTEGER NULL,
    `bpDia` INTEGER NULL,
    `pulse` INTEGER NULL,
    `tempF` DECIMAL(4, 1) NULL,
    `weightKg` DECIMAL(5, 1) NULL,
    `sleepHrs` DECIMAL(3, 1) NULL,
    `mood` INTEGER NULL,
    `craving` INTEGER NULL,
    `withdrawal` VARCHAR(191) NULL,
    `note` TEXT NULL,

    INDEX `DailyNote_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Medicine` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `form` VARCHAR(191) NOT NULL,
    `strength` VARCHAR(191) NULL,
    `unit` VARCHAR(191) NOT NULL DEFAULT 'tab',
    `reorderAt` INTEGER NOT NULL DEFAULT 20,

    INDEX `Medicine_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MedicineStock` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `medicineId` VARCHAR(191) NOT NULL,
    `batchNo` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `expiry` DATETIME(3) NOT NULL,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `MedicineStock_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Prescription` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `medicineId` VARCHAR(191) NOT NULL,
    `doctorId` VARCHAR(191) NOT NULL,
    `dose` VARCHAR(191) NOT NULL,
    `days` INTEGER NOT NULL,
    `startDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `active` BOOLEAN NOT NULL DEFAULT true,

    INDEX `Prescription_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DoseGiven` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `prescriptionId` VARCHAR(191) NOT NULL,
    `givenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `givenById` VARCHAR(191) NOT NULL,
    `slot` VARCHAR(191) NOT NULL,

    INDEX `DoseGiven_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Invoice` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `number` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `items` JSON NOT NULL,
    `total` DECIMAL(10, 2) NOT NULL,
    `discount` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `status` ENUM('PAID', 'PARTIAL', 'UNPAID') NOT NULL DEFAULT 'UNPAID',
    `dueDate` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Invoice_centerId_idx`(`centerId`),
    UNIQUE INDEX `Invoice_centerId_number_key`(`centerId`, `number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `mode` ENUM('CASH', 'UPI', 'CARD', 'BANK') NOT NULL,
    `razorpayId` VARCHAR(191) NULL,
    `reference` VARCHAR(191) NULL,
    `paidAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Payment_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FollowUp` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `doneDate` DATETIME(3) NULL,
    `mode` VARCHAR(191) NOT NULL,
    `outcome` TEXT NULL,
    `relapse` BOOLEAN NOT NULL DEFAULT false,

    INDEX `FollowUp_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FamilyVisit` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `visitor` VARCHAR(191) NOT NULL,
    `relation` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `visitAt` DATETIME(3) NOT NULL,
    `notes` TEXT NULL,

    INDEX `FamilyVisit_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Consent` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `fileUrl` VARCHAR(191) NOT NULL,
    `signedDate` DATETIME(3) NOT NULL,

    INDEX `Consent_centerId_idx`(`centerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NULL,
    `userId` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `entity` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `meta` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_entity_entityId_idx`(`entity`, `entityId`),
    INDEX `AuditLog_centerId_createdAt_idx`(`centerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Setting` (
    `centerId` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `value` TEXT NOT NULL,

    PRIMARY KEY (`centerId`, `key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_centerId_fkey` FOREIGN KEY (`centerId`) REFERENCES `Center`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Assessment` ADD CONSTRAINT `Assessment_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Assessment` ADD CONSTRAINT `Assessment_assessedById_fkey` FOREIGN KEY (`assessedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Bed` ADD CONSTRAINT `Bed_wardId_fkey` FOREIGN KEY (`wardId`) REFERENCES `Ward`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Admission` ADD CONSTRAINT `Admission_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Admission` ADD CONSTRAINT `Admission_bedId_fkey` FOREIGN KEY (`bedId`) REFERENCES `Bed`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TreatmentPlan` ADD CONSTRAINT `TreatmentPlan_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TreatmentPlan` ADD CONSTRAINT `TreatmentPlan_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CounsellingSession` ADD CONSTRAINT `CounsellingSession_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CounsellingSession` ADD CONSTRAINT `CounsellingSession_counsellorId_fkey` FOREIGN KEY (`counsellorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DailyNote` ADD CONSTRAINT `DailyNote_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DailyNote` ADD CONSTRAINT `DailyNote_nurseId_fkey` FOREIGN KEY (`nurseId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MedicineStock` ADD CONSTRAINT `MedicineStock_medicineId_fkey` FOREIGN KEY (`medicineId`) REFERENCES `Medicine`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_medicineId_fkey` FOREIGN KEY (`medicineId`) REFERENCES `Medicine`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DoseGiven` ADD CONSTRAINT `DoseGiven_prescriptionId_fkey` FOREIGN KEY (`prescriptionId`) REFERENCES `Prescription`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `Invoice`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FollowUp` ADD CONSTRAINT `FollowUp_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FamilyVisit` ADD CONSTRAINT `FamilyVisit_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Consent` ADD CONSTRAINT `Consent_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

/*M!999999\- enable the sandbox mode */ 

CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) NOT NULL,
  `checksum` varchar(64) NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) NOT NULL,
  `logs` text DEFAULT NULL,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `applied_steps_count` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



/*M!999999\- enable the sandbox mode */ 





INSERT INTO `Bed` (`id`, `centerId`, `wardId`, `number`, `occupied`) VALUES ('cmxlmfojm0008ks7dyb33h43p','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-1',0),
('cmxlmfojm0009ks7dr9ex1ar1','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-2',0),
('cmxlmfojm000aks7dqoddmkun','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-3',0),
('cmxlmfojm000bks7d8ay0fwe6','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-4',0),
('cmxlmfojn000cks7dnmliw3ut','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-5',0),
('cmxlmfojn000dks7dgklltpaq','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-6',0),
('cmxlmfojn000eks7dfpmhquff','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-7',0),
('cmxlmfojn000fks7dkr33qoym','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-8',0),
('cmxlmfojn000gks7d8s7x7224','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-9',0),
('cmxlmfojn000hks7du13k294a','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-10',0),
('cmxlmfojn000iks7dn5msvsnr','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-11',0),
('cmxlmfojn000jks7d1s05ybxx','cmxlmfo9b0001ks7dmifr0doo','cmxlmfoji0007ks7duumqlkfx','A-12',0),
('cmxlmfoju000lks7db02tu0xd','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-1',0),
('cmxlmfoju000mks7d5n55pb3c','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-2',0),
('cmxlmfoju000nks7d3u1ardaj','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-3',0),
('cmxlmfoju000oks7dyyvzspmo','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-4',0),
('cmxlmfoju000pks7dnmq6e6sm','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-5',0),
('cmxlmfoju000qks7dur337hyn','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-6',0),
('cmxlmfoju000rks7d28a4rjau','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-7',0),
('cmxlmfoju000sks7dpwjasx2x','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-8',0),
('cmxlmfoju000tks7d474i4six','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-9',0),
('cmxlmfoju000uks7dprfqr2tk','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojp000kks7d694jdzen','B-10',0),
('cmxlmfojx000wks7dqgssrasy','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojw000vks7dbomeytks','W-1',0),
('cmxlmfojx000xks7dnsmkvc60','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojw000vks7dbomeytks','W-2',0),
('cmxlmfojx000yks7domb5sk3u','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojw000vks7dbomeytks','W-3',0),
('cmxlmfojx000zks7dfhui8veg','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojw000vks7dbomeytks','W-4',0),
('cmxlmfojx0010ks7dm29t8p3h','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojw000vks7dbomeytks','W-5',0),
('cmxlmfojx0011ks7dxb2hcj8l','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojw000vks7dbomeytks','W-6',0),
('cmxlmfok00013ks7dm3k5ee4l','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojz0012ks7dhj6sahzr','D-1',0),
('cmxlmfok00014ks7dh733wksg','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojz0012ks7dhj6sahzr','D-2',0),
('cmxlmfok00015ks7df35u5vnd','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojz0012ks7dhj6sahzr','D-3',0),
('cmxlmfok00016ks7dcqnyjtgs','cmxlmfo9b0001ks7dmifr0doo','cmxlmfojz0012ks7dhj6sahzr','D-4',0),
('cmxlmfomd001iks7dwi5eitck','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-1',0),
('cmxlmfome001jks7d4nzmu73t','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-2',0),
('cmxlmfome001kks7dne2vjx98','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-3',0),
('cmxlmfome001lks7dktdvz1ua','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-4',0),
('cmxlmfome001mks7djyonjfxd','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-5',0),
('cmxlmfome001nks7dtlvhm2xw','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-6',0),
('cmxlmfome001oks7d18y51i94','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-7',0),
('cmxlmfome001pks7dhpn6tp8x','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-8',0),
('cmxlmfome001qks7du4hel7oq','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-9',0),
('cmxlmfome001rks7d2qk72fgl','cmxlmfoke001fks7ds8f1z105','cmxlmfomc001hks7d329nykd5','G-10',0);

INSERT INTO `Center` (`id`, `name`, `code`, `city`, `address`, `phone`, `email`, `regNo`, `upiId`, `plan`, `maxBeds`, `maxStaff`, `active`, `paidUntil`, `createdAt`, `updatedAt`) VALUES ('cmxlmfo9b0001ks7dmifr0doo','Vyasan Mukti Kendra','VMK','Pune',NULL,NULL,NULL,NULL,'vyasanmukti@upi','STANDARD',80,25,1,'2027-12-13 09:08:19.724','2026-12-13 09:08:19.727','2026-12-13 09:08:19.727'),
('cmxlmfoke001fks7ds8f1z105','Navjeevan Kendra','NK','Nashik',NULL,NULL,NULL,NULL,'navjeevan@upi','BASIC',30,8,1,'2027-12-13 09:08:20.125','2026-12-13 09:08:20.126','2026-12-13 09:08:20.126');








INSERT INTO `Medicine` (`id`, `centerId`, `name`, `form`, `strength`, `unit`, `reorderAt`) VALUES ('cmxlmfok30017ks7dreneo2xn','cmxlmfo9b0001ks7dmifr0doo','Chlordiazepoxide','Tablet','25 mg','tab',100),
('cmxlmfok30018ks7ddshb31fl','cmxlmfo9b0001ks7dmifr0doo','Thiamine','Tablet','100 mg','tab',150),
('cmxlmfok30019ks7d3r6dnlqg','cmxlmfo9b0001ks7dmifr0doo','Naltrexone','Tablet','50 mg','tab',60),
('cmxlmfok3001aks7dxfd3qg7o','cmxlmfo9b0001ks7dmifr0doo','Buprenorphine','Sublingual tab','2 mg','tab',40),
('cmxlmfok3001bks7d98glmw2a','cmxlmfo9b0001ks7dmifr0doo','Multivitamin B-complex','Tablet',NULL,'tab',200),
('cmxlmfok3001cks7dv7js2cdz','cmxlmfo9b0001ks7dmifr0doo','Lorazepam','Tablet','2 mg','tab',30),
('cmxlmfok3001dks7djygyjjkr','cmxlmfo9b0001ks7dmifr0doo','Nicotine gum','Gum','2 mg','tab',50),
('cmxlmfok3001eks7d2htuo69n','cmxlmfo9b0001ks7dmifr0doo','Ondansetron','Tablet','4 mg','tab',50),
('cmxlmfomg001sks7d2b318w1u','cmxlmfoke001fks7ds8f1z105','Chlordiazepoxide','Tablet','25 mg','tab',100),
('cmxlmfomg001tks7d5y9lgkmx','cmxlmfoke001fks7ds8f1z105','Thiamine','Tablet','100 mg','tab',150),
('cmxlmfomg001uks7drgvnrpup','cmxlmfoke001fks7ds8f1z105','Naltrexone','Tablet','50 mg','tab',60),
('cmxlmfomg001vks7d89jkjfaj','cmxlmfoke001fks7ds8f1z105','Buprenorphine','Sublingual tab','2 mg','tab',40),
('cmxlmfomg001wks7dh5ro5vxq','cmxlmfoke001fks7ds8f1z105','Multivitamin B-complex','Tablet',NULL,'tab',200),
('cmxlmfomg001xks7dszs8ti6t','cmxlmfoke001fks7ds8f1z105','Lorazepam','Tablet','2 mg','tab',30),
('cmxlmfomg001yks7d2l4u6489','cmxlmfoke001fks7ds8f1z105','Nicotine gum','Gum','2 mg','tab',50),
('cmxlmfomg001zks7de93ctbct','cmxlmfoke001fks7ds8f1z105','Ondansetron','Tablet','4 mg','tab',50);





INSERT INTO `Setting` (`centerId`, `key`, `value`) VALUES ('cmxlmfo9b0001ks7dmifr0doo','centerName','Vyasan Mukti Kendra'),
('cmxlmfo9b0001ks7dmifr0doo','feeAdmission','2000'),
('cmxlmfo9b0001ks7dmifr0doo','feeDetoxPerDay','1200'),
('cmxlmfo9b0001ks7dmifr0doo','feeMonthlyStay','18000'),
('cmxlmfo9b0001ks7dmifr0doo','feeOpdSession','500'),
('cmxlmfo9b0001ks7dmifr0doo','upiId','vyasanmukti@upi'),
('cmxlmfoke001fks7ds8f1z105','centerName','Navjeevan Kendra'),
('cmxlmfoke001fks7ds8f1z105','feeAdmission','2000'),
('cmxlmfoke001fks7ds8f1z105','feeDetoxPerDay','1200'),
('cmxlmfoke001fks7ds8f1z105','feeMonthlyStay','18000'),
('cmxlmfoke001fks7ds8f1z105','feeOpdSession','500'),
('cmxlmfoke001fks7ds8f1z105','upiId','navjeevan@upi');


INSERT INTO `User` (`id`, `centerId`, `name`, `email`, `phone`, `passwordHash`, `role`, `active`, `createdAt`, `updatedAt`) VALUES ('cmxlmfo930000ks7dbmfy55sk',NULL,'Platform Owner','owner@vyasanmukti.in','9000000001','$2b$10$1nWkO4Pw2RrYA2s87P8zHO6/9CHpGp7rFwZ/nikvd1E2JFd.oUode','SUPER_ADMIN',1,'2026-12-13 09:08:19.719','2026-12-13 09:08:19.719'),
('cmxlmfobk0002ks7dahj4o77a','cmxlmfo9b0001ks7dmifr0doo','Admin','admin@vyasanmukti.in','9822011223','$2b$10$fsnmakdTp7X4huNNwCruzetihvCIxivDfBN0.aJBauechdXgwJdTS','ADMIN',1,'2026-12-13 09:08:19.808','2026-12-13 09:08:19.808'),
('cmxlmfodl0003ks7dzt94rmy4','cmxlmfo9b0001ks7dmifr0doo','Accountant / Partner','accounts@vyasanmukti.in','9552013131','$2b$10$HCIXhTfPm9GP9Ycx/zZ5RuE2OtCXGIJ4NEhU2AYdFK6K8eIExLoii','ACCOUNTANT',1,'2026-12-13 09:08:19.881','2026-12-13 09:08:19.881'),
('cmxlmfofj0004ks7d0nyemnph','cmxlmfo9b0001ks7dmifr0doo','Doctor','doctor@vyasanmukti.in','9822044556','$2b$10$TMLo.mbF3Z1hWrRhbnOgq.lVLlJz27qeoMD0aWz5YxqRMe17oKyeq','DOCTOR',1,'2026-12-13 09:08:19.951','2026-12-13 09:08:19.951'),
('cmxlmfohf0005ks7dbqkr499f','cmxlmfo9b0001ks7dmifr0doo','Counsellor','counsellor@vyasanmukti.in','9730012121','$2b$10$/n575NSmxvC2OhHn2eiaNuZgH61hUWq/5M7HUBS6cHQEaKIITvpye','COUNSELLOR',1,'2026-12-13 09:08:20.019','2026-12-13 09:08:20.019'),
('cmxlmfojb0006ks7dh5goh8c6','cmxlmfo9b0001ks7dmifr0doo','Nurse','nurse@vyasanmukti.in','9665078787','$2b$10$GTYbIFz20Lu.t8ny2zjoY.8JVxQQSuChn3VB0cor7cIuWGlKVRisK','NURSE',1,'2026-12-13 09:08:20.087','2026-12-13 09:08:20.087'),
('cmxlmfom9001gks7dywuurpc4','cmxlmfoke001fks7ds8f1z105','Navjeevan Admin','admin@navjeevan.in','9822099999','$2b$10$pD6EkZde1w5wGPD7/OhiAOoxtbMqxkIkijCmSGtfwCclsjsFt2KsO','ADMIN',1,'2026-12-13 09:08:20.193','2026-12-13 09:08:20.193');

INSERT INTO `Ward` (`id`, `centerId`, `name`, `gender`) VALUES ('cmxlmfoji0007ks7duumqlkfx','cmxlmfo9b0001ks7dmifr0doo','Men\'s Ward A','MALE'),
('cmxlmfojp000kks7d694jdzen','cmxlmfo9b0001ks7dmifr0doo','Men\'s Ward B','MALE'),
('cmxlmfojw000vks7dbomeytks','cmxlmfo9b0001ks7dmifr0doo','Women\'s Ward','FEMALE'),
('cmxlmfojz0012ks7dhj6sahzr','cmxlmfo9b0001ks7dmifr0doo','Detox Unit',NULL),
('cmxlmfomc001hks7d329nykd5','cmxlmfoke001fks7ds8f1z105','General Ward',NULL);

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('5ac787bd-6f10-499b-8635-03544df0dc78','e3365d69ce24ff18d2567417cfbcc4bdf0f984d4b978dddb1f67f046f7461a88','2026-12-13 09:08:19.212','20261211191519_init',NULL,NULL,'2026-12-13 09:08:19.114',1);


SET FOREIGN_KEY_CHECKS=1;
