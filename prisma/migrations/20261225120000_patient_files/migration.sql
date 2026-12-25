-- Patient photos, signed consent forms and encrypted Aadhaar numbers.
-- Also run by src/lib/ensure-tables.ts when the server starts, so every statement must be safe to repeat.

-- CreateTable
CREATE TABLE IF NOT EXISTS `PatientFile` (
    `id` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `mime` VARCHAR(64) NOT NULL,
    `size` INTEGER NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PatientFile_centerId_idx`(`centerId`),
    INDEX `PatientFile_patientId_idx`(`patientId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `PatientFile_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `PatientIdentity` (
    `patientId` VARCHAR(191) NOT NULL,
    `centerId` VARCHAR(191) NOT NULL,
    `aadhaarEnc` VARCHAR(255) NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PatientIdentity_centerId_idx`(`centerId`),
    PRIMARY KEY (`patientId`),
    CONSTRAINT `PatientIdentity_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
