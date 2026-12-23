package com.myhomegym;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

import com.myhomegym.auth.PasswordResetCommand;
import com.myhomegym.backup.RestoreBackupCommand;

@SpringBootApplication
@ConfigurationPropertiesScan
public class MyHomeGymApplication {

    public static void main(String[] args) {
        if (PasswordResetCommand.isIn(args)) {
            System.exit(PasswordResetCommand.run(args));
        }
        if (RestoreBackupCommand.isIn(args)) {
            System.exit(RestoreBackupCommand.run(args));
        }
        SpringApplication.run(MyHomeGymApplication.class, args);
    }
}
