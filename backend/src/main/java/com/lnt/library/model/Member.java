package com.lnt.library.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

/** A registered library member. One member has many loans and reservations. */
@Entity
public class Member {

    public enum Status { ACTIVE, SUSPENDED, INACTIVE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long memberId;

    @NotBlank @Size(max = 20)
    private String membershipNumber;

    @NotBlank @Size(min = 2, max = 120)
    private String fullName;

    @NotBlank @Email @Size(max = 150)
    private String email;

    @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits")
    private String phone;

    @NotNull @PastOrPresent
    private LocalDate joinDate = LocalDate.now();

    @NotNull
    @Enumerated(EnumType.STRING)
    private Status memberStatus = Status.ACTIVE;

    /** Optimistic lock: a PUT carrying an older version is rejected with 409. */
    @Version
    private long version;

    public Long getMemberId() { return memberId; }
    public void setMemberId(Long memberId) { this.memberId = memberId; }
    public String getMembershipNumber() { return membershipNumber; }
    public void setMembershipNumber(String membershipNumber) { this.membershipNumber = membershipNumber; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }
    public Status getMemberStatus() { return memberStatus; }
    public void setMemberStatus(Status memberStatus) { this.memberStatus = memberStatus; }
    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}
